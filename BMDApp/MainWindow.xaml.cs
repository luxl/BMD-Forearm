using Microsoft.UI;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Shapes;
using Microsoft.Web.WebView2.Core;
using System;
using System.Configuration;
using System.Diagnostics;
using System.Net.Http;
using System.Text.Json;
using System.Text.Json.Serialization;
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
        
        
        public MainWindow()
        {
            InitializeComponent();
            ConfigureWindow();

            var bmdProcessPath = ConfigurationManager.AppSettings.Get("BmdExePath");
            var bmdUriBuilder = new UriBuilder(ConfigurationManager.AppSettings.Get("BmdUri"));
            bmdUri = bmdUriBuilder.Uri;
            bmdProcess = InitBmdProcess(bmdProcessPath, bmdUri);

            InitBmd();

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
                    RedirectStandardError = true,
                    RedirectStandardOutput = true,
                    WorkingDirectory = System.IO.Path.GetDirectoryName(bmdPath)
                }
            };
            process.Start();

            ChildProcessTracker.AddProcess(process);
            return process;
        }

        private async void InitBmd()
        {
            rootFrame.Navigate(typeof(InitPage));
            var handler = new HttpClientHandler();
            handler.ClientCertificateOptions = ClientCertificateOption.Manual;
            handler.ServerCertificateCustomValidationCallback =
                (httpRequestMessage, cert, cetChain, policyErrors) =>
                {
                    return true;
                };

            using var client = new HttpClient(handler);
            client.Timeout = TimeSpan.FromMinutes(5);

            var checkUri = new Uri(bmdUri, "/api/user/check");

            var result = await client.PostAsync(checkUri, new StringContent(""));

            rootFrame.Navigate(typeof(BMDWebPage));

        }

        private void ConfigureWindow()
        {
            _appWindow = GetAppWindowForCurrentWindow();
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
            bmdProcess.Close();
            bmdProcess.Dispose();
        }
    }
}
