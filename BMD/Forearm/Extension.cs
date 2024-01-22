using BMD.Forearm.Camera;
using BMD.Forearm.Detector;
using BMD.Forearm.Tube;

namespace BMD.Forearm;

public static class Extension
{
    public static IServiceCollection AddForearmService(this IServiceCollection services)
    {
        services.AddCameraService();
        services.AddTubePortControlService();
        services.AddDetectorService();

        return services;
    }
}