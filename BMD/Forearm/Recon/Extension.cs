using BMD.Forearm.Scan;

namespace BMD.Forearm.Recon
{
    public static class Extension
    {
        public static IServiceCollection AddForearmReconService(this IServiceCollection services)
        {
            services.AddSingleton<ReconService>();

            return services;
        }

        public static WebApplication InitReconService(this WebApplication app)
        {
            app.Services.GetRequiredService<ReconService>();

            return app;
        }
    }
}

