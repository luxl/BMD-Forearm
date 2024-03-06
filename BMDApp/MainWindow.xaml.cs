using Microsoft.UI;
using Microsoft.UI.Dispatching;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using System;
using System.Configuration;
using System.Diagnostics;
using System.Net.Http;
using System.Threading;
using Windows.Graphics;

//using Windows.UI.WindowManagement;
using WinRT.Interop;

// To learn more about WinUI, the WinUI project structure,
// and more about our project templates, see: http://aka.ms/winui-project-info.

namespace BMDApp
{
    /// <summary>
    /// An empty window that can be used on its own or navigated to within a Frame.
    /// </summary>
    public sealed partial class MainWindow : Window
    {

        private AppWindow _appWindow;
        private readonly Process bmdProcess;
        private readonly Uri bmdUri;
        private readonly string mode;

        public MainWindow()
        {
            InitializeComponent();

            Title = "英纳瑞骨密度仪";
            ExtendsContentIntoTitleBar = true;

            var bmdProcessPath = ConfigurationManager.AppSettings.Get("BmdExePath");
            var bmdForearmDetectorDevicePath = ConfigurationManager.AppSettings.Get("BmdDetectorExePath");
            var bmdForearmComPort = ConfigurationManager.AppSettings.Get("COM");

            var bmdUriBuilder = new UriBuilder(ConfigurationManager.AppSettings.Get("BmdUri"));
            bmdUri = bmdUriBuilder.Uri;

            mode = ConfigurationManager.AppSettings.Get("Mode");
            if (mode == "Release")
            {
                InitDetectorProcess(bmdForearmDetectorDevicePath, bmdForearmComPort);
                bmdProcess = InitBmdProcess(bmdProcessPath, bmdUri);
                var timer = this.DispatcherQueue.CreateTimer();
                timer.Tick += BMDProcessAliveHeartBeat;
                timer.Interval = TimeSpan.FromSeconds(5);
                timer.Start();
                //Task.Run();
            }
            _appWindow = GetAppWindowForCurrentWindow();

            InitBmd();
        }

        private Process InitDetectorProcess(string bmdDetectorPath, string comPort)
        {
            var process = new Process
            {
                StartInfo =
                {
                    FileName = bmdDetectorPath,
                    Arguments = $"--urls http://localhost:5000 --BmdTubePort:Name \"{comPort}\"",
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardError = false,
                    RedirectStandardOutput = false,
                    WorkingDirectory = System.IO.Path.GetDirectoryName(bmdDetectorPath)
                }
            };
            process.Start();

            ChildProcessTracker.AddProcess(process);
            return process;
        }

        private Process InitBmdProcess(string bmdPath, Uri uri)
        {
            var process = new Process
            {
                StartInfo =
                {
                    FileName = bmdPath,
                    Arguments = $"--urls {uri}",
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardError = false,
                    RedirectStandardOutput = false,
                    WorkingDirectory = System.IO.Path.GetDirectoryName(bmdPath)
                }
            };
            process.Start();

            ChildProcessTracker.AddProcess(process);
            return process;
        }

        private async void InitBmd()
        {
            ConfigureLoadingWindow();
            rootFrame.Navigate(typeof(InitPage));


            var handler = new HttpClientHandler
            {
                ClientCertificateOptions = ClientCertificateOption.Manual,
                ServerCertificateCustomValidationCallback =
                (httpRequestMessage, cert, cetChain, policyErrors) =>
                {
                    return true;
                }
            };

            using var client = new HttpClient(handler);
            client.Timeout = TimeSpan.FromMinutes(5);

            var checkUri = new Uri(bmdUri, "/api/user/check");

            var httpContent = new StringContent("");

            for (int i = 0; i < 10; ++i)
            {
                try
                {
                    await client.PostAsync(checkUri, httpContent);
                    break;
                }
                catch
                {
                    Thread.Sleep(TimeSpan.FromSeconds(3));
                }
            }
            await client.PostAsync(checkUri, httpContent);
            rootFrame.Navigate(typeof(BMDWebPage));
            ConfigureWindow();
        }

        private void BMDProcessAliveHeartBeat(object sender, object e)
        {
            if (bmdProcess.HasExited)
            {
                DispatcherQueueTimer timer = (DispatcherQueueTimer)sender;
                timer.Stop();

                var errTitle = "错误";
                var errMsg = "程序异常退出，请联系工程师。";
                _ = MessageBoxUI.MessageBox(IntPtr.Zero, errMsg, errTitle, MessageBoxUI.MB_OK | MessageBoxUI.MB_ICONERROR);
                this.Close();
            }
        }

        private void ConfigureLoadingWindow()
        {
            _appWindow.MoveInZOrderAtTop();
            _appWindow.ResizeClient(new SizeInt32(300, 300));

            PointInt32 CenteredPosition = _appWindow.Position;
            IntPtr hWnd = WindowNative.GetWindowHandle(this);

            WindowId myWndId = Win32Interop.GetWindowIdFromWindow(hWnd);

            var displayArea = DisplayArea.GetFromWindowId(myWndId, DisplayAreaFallback.Nearest);

            CenteredPosition.X = (displayArea.WorkArea.Width - _appWindow.Size.Width) / 2;
            CenteredPosition.Y = (displayArea.WorkArea.Height - _appWindow.Size.Height) / 2;
            _appWindow.Move(CenteredPosition);
            //_appWindow.SetPresenter(AppWindowPresenterKind.Overlapped);
            var _presenter = _appWindow.Presenter as OverlappedPresenter;

            _presenter.IsMaximizable = false;
            _presenter.IsMinimizable = false;
            _presenter.SetBorderAndTitleBar(false, false);
            _presenter.IsResizable = false;
            //_appWindow.TitleBar.ExtendsContentIntoTitleBar = true;
            //_appWindow.TitleBar.IconShowOptions = IconShowOptions.HideIconAndSystemMenu;

        }

        private void ConfigureWindow()
        {
            _appWindow.SetPresenter(AppWindowPresenterKind.FullScreen);
            _appWindow.MoveInZOrderAtTop();
        }


        private AppWindow GetAppWindowForCurrentWindow()
        {
            IntPtr hWnd = WindowNative.GetWindowHandle(this);
            WindowId myWndId = Win32Interop.GetWindowIdFromWindow(hWnd);
            return AppWindow.GetFromWindowId(myWndId);
        }

        public void Window_Closed(object sender, WindowEventArgs args)
        {
            if (mode == "Release")
            {
                bmdProcess.Close();
                bmdProcess.Dispose();
            }
        }
    }
}
