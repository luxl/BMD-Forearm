using Microsoft.UI;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Shapes;
using Microsoft.Web.WebView2.Core;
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
        private readonly Uri _bmdUri;

        public MainWindow()
        {
            var bmdProcessPath = ConfigurationManager.AppSettings.Get("BmdExePath");
            var uriBuilder = new UriBuilder(ConfigurationManager.AppSettings.Get("BmdUri"));

            bmdProcess = InitBmd(bmdProcessPath, uriBuilder.Uri);

            InitializeComponent();

            ConfigureWindow();
            _bmdUri = uriBuilder.Uri;
            ConfigureBmdWeb(_bmdUri);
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
            BmdWeb.HorizontalAlignment = HorizontalAlignment.Stretch;
            BmdWeb.VerticalAlignment = VerticalAlignment.Stretch;

            BmdWeb.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled = false;
            BmdWeb.CoreWebView2.Settings.AreDevToolsEnabled = false;
            BmdWeb.CoreProcessFailed += (webView, arg) => {
                Trace.WriteLine($"BmdWeb.CoreProcessFailed : FailKind > {arg.ProcessFailedKind}  Reason > {arg.Reason}");
                switch (arg.ProcessFailedKind)
                {
                    case CoreWebView2ProcessFailedKind.BrowserProcessExited:
                        RecreateWebView();
                        break;
                    case CoreWebView2ProcessFailedKind.RenderProcessUnresponsive:
                        RecreateWebView();
                        break;
                    case CoreWebView2ProcessFailedKind.RenderProcessExited:
                    case CoreWebView2ProcessFailedKind.FrameRenderProcessExited:
                        BmdWeb.Reload();
                        break;

                }
                
                //RecreateWebView();
            } ;
        }

        async void RecreateWebView()
        {
            //this.UnloadObject(BmdWeb);


            this.InitializeComponent();

            await BmdWeb.EnsureCoreWebView2Async();

/*            BmdWeb.Width = 1000;
            BmdWeb.Height = 1000;
            BmdWeb.TabIndex = 1;
            

            Trace.WriteLine($"{BmdWeb.HorizontalAlignment} {BmdWeb.VerticalAlignment}");*/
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
                    WorkingDirectory = System.IO.Path.GetDirectoryName(bmdPath)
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
