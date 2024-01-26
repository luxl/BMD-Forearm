using BMD.Forearm.Camera;
using BMD.Forearm.Detector;

namespace BMD.Forearm;

public static class Extension
{
    public static IServiceCollection AddForearmService(this IServiceCollection services)
    {
        services.AddCameraService();
        services.AddDetectorService();

        return services;
    }
}