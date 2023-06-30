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

        public MainWindow()
        {
            var bmdProcessPath = ConfigurationManager.AppSettings.Get("BmdExePath");


            bmdProcess = InitBmd(bmdProcessPath);

            var uriBuilder = new UriBuilder(ConfigurationManager.AppSettings.Get("BmdUri"));

            this.InitializeComponent();
            BmdWeb.Source = uriBuilder.Uri;
        }

        private Process InitBmd(string bmdPath) 
        {
            return Process.Start(bmdPath);
        }

        public void Window_Closed(object sender, WindowEventArgs args)
        {
            bmdProcess.Close();
            bmdProcess.Dispose();
        }
    }
}
