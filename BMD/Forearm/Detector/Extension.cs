using BMD.Forearm.Tube;

namespace BMD.Forearm.Detector;

public static class Extension
{
    public static IServiceCollection AddDetectorService(this IServiceCollection services)
    {
        services.AddSingleton<IDetector<TubePayload>, DetectorService>();
        return services;
    }
}