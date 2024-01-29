using BMD.Forearm.Camera;
using BMD.Forearm.Detector;
using BMD.Forearm.Recon;

namespace BMD.Forearm;

public static class Extension
{
    public static IServiceCollection AddForearmService(this IServiceCollection services)
    {
        services.AddCameraService();
        services.AddForearmScanService();
        services.AddForearmReconService();

        return services;
    }

    public static WebApplication InitForearmService(this WebApplication app)
    {
        app.InitForearmScanService();
        app.InitReconService();

        return app;
    }
}