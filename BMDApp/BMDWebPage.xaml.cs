using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Navigation;
using Microsoft.Web.WebView2.Core;
using System;
using System.Collections.Generic;
using System.Configuration;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices.WindowsRuntime;
using Windows.Foundation;
using Windows.Foundation.Collections;

// To learn more about WinUI, the WinUI project structure,
// and more about our project templates, see: http://aka.ms/winui-project-info.

namespace BMDApp
{
    /// <summary>
    /// An empty page that can be used on its own or navigated to within a Frame.
    /// </summary>
    public sealed partial class BMDWebPage : Page
    {
        private readonly Uri _bmdUri;

        public BMDWebPage()
        {
            InitializeComponent();
            var bmdUriBuilder = new UriBuilder(ConfigurationManager.AppSettings.Get("BmdUri"));
            _bmdUri = bmdUriBuilder.Uri;
            ConfigureBmdWeb(_bmdUri);
        }

        private async void ConfigureBmdWeb(Uri uri)
        {
            BmdWeb.Source = uri;
            await BmdWeb.EnsureCoreWebView2Async();
            BmdWeb.HorizontalAlignment = HorizontalAlignment.Stretch;
            BmdWeb.VerticalAlignment = VerticalAlignment.Stretch;

            BmdWeb.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled = false;
         //   BmdWeb.CoreWebView2.Settings.AreDevToolsEnabled = false;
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
            };
            BmdWeb.WebMessageReceived += CloseWindow;
        }

        void RecreateWebView()
        {
            //this.UnloadObject(BmdWeb);

            _contentLoaded = false;

            this.InitializeComponent();
            ConfigureBmdWeb(_bmdUri);
        }
        void CloseWindow(object sender, CoreWebView2WebMessageReceivedEventArgs args)
        {
            var msg = args.TryGetWebMessageAsString();
            if(msg == "shutdown")
            {
                App.m_window.Close();
            }
        }
    }
}
