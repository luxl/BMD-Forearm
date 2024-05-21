namespace BMDAppWinForm
{
    internal static class Program
    {
        // single instance application
        static Mutex mutex = new Mutex(true, "bmd-forearm-app");

        /// <summary>
        ///  The main entry point for the application.
        /// </summary>
        [STAThread]
        static void Main()
        {
            if (!mutex.WaitOne(TimeSpan.Zero, true)) return;
            // To customize application configuration such as set high DPI settings or default font,
            // see https://aka.ms/applicationconfiguration.
            ApplicationConfiguration.Initialize();
            Application.Run(new BmdForm());

            // release mutex after the form is closed.
            mutex.ReleaseMutex();
            mutex.Dispose();

        }
    }
}