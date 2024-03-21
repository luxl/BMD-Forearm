
using System.Threading;

namespace BMD.Tools
{
    public class EmbeddedPsqlServerHostService(MysticMind.PostgresEmbed.PgServer server) : BackgroundService
    {
        private bool disposed = false;

        protected override async Task ExecuteAsync(CancellationToken cancellationToken)
        {
            await server.StopAsync(cancellationToken);
            await server.StartAsync(cancellationToken);

        }
        public override async Task StopAsync(CancellationToken cancellationToken)
        {
            await base.StopAsync(cancellationToken);
            await server.StopAsync(cancellationToken);
        }
        protected virtual void Dispose(bool disposing)
        {
            if (disposed)
            {
                return;
            }
            if(disposing)
            {

            }
            base.Dispose();
            server.Dispose();
            disposed = true;
        }
        ~EmbeddedPsqlServerHostService()
        {
            //必须为false
            Dispose(false);
        }

        public override void Dispose()
        {
            Dispose(true);
            GC.SuppressFinalize(this);
        }
    }
}
