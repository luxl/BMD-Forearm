using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;
using System.Configuration;
using System.Diagnostics;
using System.Runtime.InteropServices;

namespace BMDAppWinForm
{
    public partial class BmdForm : Form
    {
        private CancellationTokenSource loadingCTS;
        private readonly Process bmdProcess;
        private readonly Process detectorProcess;
        private readonly Uri bmdUri;
        private readonly string mode;

        public BmdForm()
        {
            this.Hide();
            var uri = ConfigurationManager.AppSettings.Get("BmdUri") ?? throw new Exception("BmdUri empty");
            var bmdUriBuilder = new UriBuilder(uri);
            bmdUri = bmdUriBuilder.Uri;

            loadingCTS = new CancellationTokenSource();
            var splash = new SplashScreen(loadingCTS.Token);
            Task trd = new(() => Application.Run(splash), loadingCTS.Token);
            trd.Start();

            mode = ConfigurationManager.AppSettings.Get("Mode") ?? "Debug";

            if (mode == "Release")
            {
                var bmdProcessPath = ConfigurationManager.AppSettings.Get("BmdExePath") ?? throw new Exception("BmdExePath empty");
                var bmdForearmDetectorDevicePath = ConfigurationManager.AppSettings.Get("BmdDetectorExePath") ?? throw new Exception("BmdDetectorExePath empty");
                var bmdForearmComPort = ConfigurationManager.AppSettings.Get("COM") ?? throw new Exception("COM empty");

                InitDetectorProcess(bmdForearmDetectorDevicePath, bmdForearmComPort);
                bmdProcess = InitBmdProcess(bmdProcessPath, bmdUri);
                this.FormClosed += FormHandler;

                Task.Run(async () => await EnsureBMDStart(loadingCTS.Token), loadingCTS.Token);
            }

            InitBmd(bmdUri).Wait();


            InitializeComponent();
            Load += FormLoad;

            loadingCTS.Cancel();

            //FormBorderStyle = FormBorderStyle.None;
            //TopMost = true;
            //WindowState = FormWindowState.Maximized;
            ConfigureBmdWeb(bmdUriBuilder.Uri);

            this.Activate();
            this.BringToFront();
            this.Focus();
            this.Show();
        }
        protected void FormHandler(object sender, FormClosedEventArgs e)
        {
            if (mode == "Release")
            {
                bmdProcess?.Close();
                detectorProcess?.Close();
            }
        }

        private void FormLoad(object? sender, EventArgs e)
        {
            this.WindowState = FormWindowState.Maximized;
            this.FormBorderStyle = FormBorderStyle.None;
            // full screen
            this.WindowState = FormWindowState.Normal;
            this.Location = new Point(0, 0);
            Screen currentScreen = Screen.FromHandle(this.Handle);

            this.Size = new System.Drawing.Size(currentScreen.Bounds.Width, currentScreen.Bounds.Height);
            this.BackColor = Color.FromArgb(15, 40, 66);
            //this.TopMost = true;
            //this.BringToFront();
            BmdWeb.Location = new Point(0, 0);
            BmdWeb.BackColor = Color.FromArgb(15, 40, 66);
            BmdWeb.Location = new Point(0, 0);
            BmdWeb.BackColor = Color.FromArgb(16, 37, 63);
            BmdWeb.Size = this.Size;
            BmdWeb.Size = this.Size;
        }
        private async void ClearBrowserCache()
        {
            await this.BmdWeb.CoreWebView2.Profile.ClearBrowsingDataAsync();
        }

        private static async Task InitBmd(Uri bmdUri)
        {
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

            var localHostUri = new Uri(bmdUri.ToString().Replace("0.0.0.0", "localhost"));
            var checkUri = new Uri(localHostUri, "/api/user/check");

            var httpContent = new StringContent("");

            for (int i = 0; i < 10; ++i)
            {
                Trace.WriteLine(i);
                try
                {
                    await client.PostAsync(checkUri, httpContent).ConfigureAwait(false);
                    break;
                }
                catch
                {
                    Thread.Sleep(TimeSpan.FromSeconds(3));
                }
            }
            try
            {
                await client.PostAsync(checkUri, httpContent);
            }
            catch
            {
                var errTitle = "错误";
                var errMsg = "服务异常，请联系工程师。";
                MessageBox.Show(errMsg, errTitle, MessageBoxButtons.OK, MessageBoxIcon.Error, MessageBoxDefaultButton.Button1, MessageBoxOptions.DefaultDesktopOnly);
                throw;
            }
        }


        private Task EnsureBMDStart(CancellationToken cancellation)
        {
            return new Task(() =>
            {
                while (!cancellation.IsCancellationRequested)
                {
                    BMDProcessAliveHeartBeat();
                    Thread.Sleep(TimeSpan.FromSeconds(5));
                }
            });
        }

        private void BMDProcessAliveHeartBeat()
        {
            if (bmdProcess.HasExited)
            {
                var errTitle = "错误";
                var errMsg = "程序异常退出，请联系工程师。";
                MessageBox.Show(errMsg, errTitle, MessageBoxButtons.OK, MessageBoxIcon.Error, MessageBoxDefaultButton.Button1, MessageBoxOptions.DefaultDesktopOnly);
                Application.Exit();
            }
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

        #region Win32 API
        [DllImport("user32.dll")]
        static extern IntPtr GetDC(IntPtr ptr);
        [DllImport("gdi32.dll")]
        static extern int GetDeviceCaps(
        IntPtr hdc, // handle to DC
        int nIndex // index of capability
        );
        [DllImport("user32.dll", EntryPoint = "ReleaseDC")]
        static extern IntPtr ReleaseDC(IntPtr hWnd, IntPtr hDc);
        #endregion
        #region DeviceCaps常量
        const int HORZRES = 8;
        const int VERTRES = 10;
        const int LOGPIXELSX = 88;
        const int LOGPIXELSY = 90;
        const int DESKTOPVERTRES = 117;
        const int DESKTOPHORZRES = 118;
        #endregion

        #region 属性
        /// <summary>
        /// 获取屏幕分辨率当前物理大小
        /// </summary>
        public static Size WorkingArea
        {
            get
            {
                IntPtr hdc = GetDC(IntPtr.Zero);
                Size size = new Size();
                size.Width = GetDeviceCaps(hdc, HORZRES);
                size.Height = GetDeviceCaps(hdc, VERTRES);
                ReleaseDC(IntPtr.Zero, hdc);
                return size;
            }
        }
        /// <summary>
        /// 当前系统DPI_X 大小 一般为96
        /// </summary>
        public static int DpiX
        {
            get
            {
                IntPtr hdc = GetDC(IntPtr.Zero);
                int DpiX = GetDeviceCaps(hdc, LOGPIXELSX);
                ReleaseDC(IntPtr.Zero, hdc);
                return DpiX;
            }
        }
        /// <summary>
        /// 当前系统DPI_Y 大小 一般为96
        /// </summary>
        public static int DpiY
        {
            get
            {
                IntPtr hdc = GetDC(IntPtr.Zero);
                int DpiY = GetDeviceCaps(hdc, LOGPIXELSY);
                ReleaseDC(IntPtr.Zero, hdc);
                return DpiY;
            }
        }

        #endregion

        private async void ConfigureBmdWeb(Uri uri)
        {
            var localHostUri = new Uri(uri.ToString().Replace("0.0.0.0", "localhost"));
            await BmdWeb.EnsureCoreWebView2Async();
            ClearBrowserCache();
            //1920*1080
            //var physicalScreenHeight = GetDeviceCaps(desktop, 117);//硬件显示器分辨率实际设置的高
            //var physicalScreenWidth = GetDeviceCaps(desktop, 118);//硬件显示器分辨率实际设置的宽

            double hScale = 1080 * 96 / (double) (this.ClientSize.Height * DpiY);
            double wScale = 1920 * 96 / (double) (this.ClientSize.Width * DpiX);

            BmdWeb.Size = this.ClientSize - new Size(BmdWeb.Location);
            BmdWeb.ZoomFactor = ClientSize.Width * DpiX * hScale <= 1920 * 96 ? hScale : wScale;
            BmdWeb.CoreWebView2.Navigate(localHostUri.AbsoluteUri);
            BmdWeb.CoreWebView2.Settings.IsPinchZoomEnabled = false;
            BmdWeb.CoreWebView2.Settings.IsZoomControlEnabled = false;
            BmdWeb.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled = false;
            BmdWeb.CoreWebView2.Settings.AreDevToolsEnabled = false;
            BmdWeb.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
            BmdWeb.CoreWebView2.PermissionRequested += (sender, args) =>
            {
                var def = args.GetDeferral();
                args.Handled = true;
                args.State = CoreWebView2PermissionState.Allow;
                def.Complete();
            };

            BmdWeb.WebMessageReceived += ReceiveMessage;
        }

        void ReceiveMessage(object sender, CoreWebView2WebMessageReceivedEventArgs args)
        {
            var msg = args.TryGetWebMessageAsString();

            var action = msg switch
            {
                "shutdown" => (WebView2 _) => ShutDown(),
                "directory.picker" => PickDirectoryAsync,
                _ => SendErrorMsg("unknown subject")
            };

            action(BmdWeb);
        }

        private static Action<WebView2> SendErrorMsg(string msg) =>
            (WebView2 sender) => sender.SendErrorResult(msg);

        private static void PickDirectoryAsync(WebView2 sender)
        {
            try
            {
                using var fbd = new FolderBrowserDialog();
                var result = fbd.ShowDialog();
                if (result == DialogResult.OK && !string.IsNullOrWhiteSpace(fbd.SelectedPath))
                {
                    sender.PostJsonMessage(new ResultPickerMessage
                    {
                        Tag = ResultTag.Ok,
                        Result = fbd.SelectedPath
                    });
                }
                else
                {
                    sender.PostJsonMessage(new ResultPickerMessage
                    {
                        Tag = ResultTag.Error,
                        Result = "folder path is empty"
                    });
                }
            }
            catch (Exception ex)
            {
                sender.PostJsonMessage(new ResultPickerMessage
                {
                    Tag = ResultTag.Error,
                    Result = ex.Message
                });
            }
        }

        private void ShutDown()
        {
            ShutDownComputer();
            this.Close();
        }

        private void ShutDownComputer()
        {
            try
            {
                ProcessStartInfo proc = new ProcessStartInfo();
                proc.FileName = "cmd";
                proc.WindowStyle = ProcessWindowStyle.Hidden;
                proc.Arguments = "/C shutdown -s -t 0";
                Process.Start(proc);
            }
            catch (Exception e)
            {
                var errTitle = "错误";
                var errMsg = "关机请求执行失败，请重试。";
                MessageBox.Show(errMsg, errTitle, MessageBoxButtons.OK, MessageBoxIcon.Error, MessageBoxDefaultButton.Button1, MessageBoxOptions.DefaultDesktopOnly);
            }
        }

        private void BmdWeb_Click(object sender, EventArgs e)
        {

        }
    }
}
