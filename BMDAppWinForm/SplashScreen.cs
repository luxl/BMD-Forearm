namespace BMDAppWinForm
{
    public partial class SplashScreen : Form
    {
        public SplashScreen(CancellationToken cancel)
        {
            this.Activate();
            this.BringToFront();
            this.Focus();

            InitializeComponent();
            FormBorderStyle = FormBorderStyle.None;

            Task trd = new (() =>
            {
                while (!cancel.IsCancellationRequested) ;

                if (this.InvokeRequired)
                {
                    Action action = delegate { this.Close(); };
                    this.Invoke(action);
                }
                else
                {
                    this.Close();
                    this.Dispose();
                }

            }, cancel);
            trd.Start();
        }

    }
}
