namespace BMD.Forearm.Camera;

public static class Extension
{
    public static IServiceCollection AddCameraService(this IServiceCollection services)
    {
        //services.AddSingleton<ICamera, MokeCameraService>();
        services.AddSingleton<ICamera, DxCameraService>();

        return services;
    }
}