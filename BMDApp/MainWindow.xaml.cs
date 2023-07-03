using Microsoft.UI;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using System;
using System.Configuration;
using System.Diagnostics;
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
        private readonly Process bmdProcess;
        private AppWindow _appWindow;

        public MainWindow()
        {
            var bmdProcessPath = ConfigurationManager.AppSettings.Get("BmdExePath");
            var uriBuilder = new UriBuilder(ConfigurationManager.AppSettings.Get("BmdUri"));

            bmdProcess = InitBmd(bmdProcessPath, uriBuilder.Uri);

            InitializeComponent();

            ConfigureWindow();
            ConfigureBmdWeb(uriBuilder.Uri);
        }

        private void ConfigureWindow()
        {
            _appWindow = GetAppWindowForCurrentWindow();
            _appWindow.SetPresenter(AppWindowPresenterKind.FullScreen);
            _appWindow.MoveInZOrderAtTop();
        }

        private async void ConfigureBmdWeb(Uri uri)
        {
            BmdWeb.Source = uri;
            await BmdWeb.EnsureCoreWebView2Async();
            BmdWeb.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled = false;
            BmdWeb.CoreWebView2.Settings.AreDevToolsEnabled = false;
        }

        private AppWindow GetAppWindowForCurrentWindow()
        {
            IntPtr hWnd = WindowNative.GetWindowHandle(this);
            WindowId myWndId = Win32Interop.GetWindowIdFromWindow(hWnd);
            return AppWindow.GetFromWindowId(myWndId);
        }
        private Process InitBmd(string bmdPath, Uri uri)
        {
            var process = new Process
            {
                StartInfo =
                {
                    FileName = bmdPath,
                    Arguments = $"--urls {uri}",
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardError = true,
                    RedirectStandardOutput = true,
                }
            };

            process.Start();
            ChildProcessTracker.AddProcess(process);
            return process;
        }

        public void Window_Closed(object sender, WindowEventArgs args)
        {
            bmdProcess.Close();
            bmdProcess.Dispose();
        }
    }
}
