using Microsoft.UI;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Microsoft.UI.Xaml.Navigation;
using System;
using System.Collections.Generic;
using System.Configuration;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices.WindowsRuntime;
using Windows.Foundation;
using Windows.Foundation.Collections;
using WinRT.Interop;

// To learn more about WinUI, the WinUI project structure,
// and more about our project templates, see: http://aka.ms/winui-project-info.

namespace BMDApp
{
    /// <summary>
    /// An empty page that can be used on its own or navigated to within a Frame.
    /// </summary>
    public sealed partial class InitPage : Page
    {
        //private AppWindow _appWindow;


        public InitPage()
        {
            InitializeComponent();
            //ConfigureWindow();
            var uriBuilder = new UriBuilder("http://5b0988e595225.cdn.sohucs.com/images/20171226/41f237b9e609434ab5e00a407a81ded7.gif");
            ConfigureWeb(uriBuilder.Uri);
        }

        private async void ConfigureWeb(Uri uri)
        {
            InitWeb.Source = uri;
            await InitWeb.EnsureCoreWebView2Async();
            InitWeb.HorizontalAlignment = HorizontalAlignment.Stretch;
            InitWeb.VerticalAlignment = VerticalAlignment.Stretch;

            InitWeb.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled = false;
            InitWeb.CoreWebView2.Settings.AreDevToolsEnabled = false;
        }
    }
}
