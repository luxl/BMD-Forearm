namespace BMD.Camera;

public static class Extension
{
    public static IServiceCollection AddCameraService(this IServiceCollection services)
    {
        services.AddSingleton<ICamera,MokeCameraService>();

        return services;
    }
}