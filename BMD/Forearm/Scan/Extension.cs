using BMD.Forearm.Scan;
using BMD.Scan;

namespace BMD.Forearm.Detector;

public static class Extension
{
    public static IServiceCollection AddDetectorService(this IServiceCollection services)
    {
        services.AddSingleton<DeviceClient>();

        services.AddSingleton<ScanService>();
        services.AddSingleton<IScanFlow, ScanService>(p => p.GetRequiredService<ScanService>());
        services.AddSingleton<IForearmScanFlow, ScanService>(p => p.GetRequiredService<ScanService>());

        return services;
    }
}