using ABI.System;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Navigation;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices.WindowsRuntime;
using Windows.Foundation;
using Windows.Foundation.Collections;
using System.Configuration;
using System.Collections.Specialized;
using System.Transactions;
using Microsoft.UI.Windowing;
using Microsoft.UI;
using WinRT.Interop;
using Windows.UI.WindowManagement;
using Windows.ApplicationModel.Core;
using System.Threading.Tasks;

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
        private Microsoft.UI.Windowing.AppWindow _appWindow;

        public MainWindow()
        {
            var bmdProcessPath = ConfigurationManager.AppSettings.Get("BmdExePath");
            var uriBuilder = new UriBuilder(ConfigurationManager.AppSettings.Get("BmdUri"));

            bmdProcess = InitBmd(bmdProcessPath, uriBuilder.Uri);

            this.InitializeComponent();

            ConfigureWindow();
            ConfigureBmdWeb(uriBuilder.Uri);
        }

        private void ConfigureWindow()
        {
            _appWindow = GetAppWindowForCurrentWindow();
            _appWindow.SetPresenter(AppWindowPresenterKind.FullScreen);
            // ExtendsContentIntoTitleBar = true;
            _appWindow.MoveInZOrderAtTop();
        }

        private async void ConfigureBmdWeb(System.Uri uri)
        {
            BmdWeb.Source = uri;
            await BmdWeb.EnsureCoreWebView2Async();
            BmdWeb.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled = false;
            BmdWeb.CoreWebView2.Settings.AreDevToolsEnabled = false;
        }


        private void BmdWeb_PreviewKeyDown(object sender, KeyRoutedEventArgs e)  
        {
            if(e.Key == Windows.System.VirtualKey.F12)
            {
                e.Handled = true;
            }
            
        }

        private Microsoft.UI.Windowing.AppWindow GetAppWindowForCurrentWindow()
        {
            IntPtr hWnd = WindowNative.GetWindowHandle(this);
            WindowId myWndId = Win32Interop.GetWindowIdFromWindow(hWnd);
            return Microsoft.UI.Windowing.AppWindow.GetFromWindowId(myWndId);
        }
        private Process InitBmd(string bmdPath, System.Uri uri) 
        {
            var process = new Process 
            {
                StartInfo =
                {
                    FileName = bmdPath,
                    Arguments = $"--urls {uri.ToString()}"
                }
            };

            process.Start();
            return process;
        }

        public void Window_Closed(object sender, WindowEventArgs args)
        {
            bmdProcess.Close();
            bmdProcess.Dispose();
        }
    }
}
