using BMD.Forearm.QA;
using BMD.Forearm.Scan;
using BMD.Scan;

namespace BMD.Forearm.Detector;

public static class Extension
{
    public static IServiceCollection AddForearmScanService(this IServiceCollection services)
    {
        services.AddSingleton<DeviceClient>();
        services.AddSingleton<ScanService>();

        return services;
    }

    public static WebApplication InitForearmScanService(this WebApplication app)
    {
        app.Services.GetRequiredService<DeviceClient>();

        app.Services.GetRequiredService<ScanService>();
        app.Services.GetRequiredService<FlatFieldService>();

        return app;
    }
}