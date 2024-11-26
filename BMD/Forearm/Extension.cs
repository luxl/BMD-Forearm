using BMD.Forearm.Battery;
using BMD.Forearm.Camera;
using BMD.Forearm.Detector;
using BMD.Forearm.Led;
using BMD.Forearm.QA;
using BMD.Forearm.Recon;

namespace BMD.Forearm;

public static class Extension
{
    public static IServiceCollection AddForearmService(this IServiceCollection services)
    {
        services.AddCameraService();
        // services.AddLedService();
        services.AddBatteryService();
        services.AddForearmScanService();
        services.AddForearmReconService();
        services.AddForearmQaService();

        return services;
    }

    public static WebApplication InitForearmService(this WebApplication app)
    {
        app.InitForearmScanService();
        app.InitReconService();

        return app;
    }
}