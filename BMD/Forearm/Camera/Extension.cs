using System.Threading.Channels;

namespace BMD.Forearm.Camera;

public static class Extension
{
    public static IServiceCollection AddCameraService(this IServiceCollection services)
    {
        // services.AddSingleton<ICamera, MokeCameraService>();
        
        var imgChannel = Channel.CreateBounded<byte[]>(new BoundedChannelOptions(8)
        {
            FullMode = BoundedChannelFullMode.DropOldest
        });
        services.AddSingleton<ChannelReader<byte[]>>(imgChannel.Reader);
        services.AddSingleton<ChannelWriter<byte[]>>(imgChannel.Writer);
        
        services.AddSingleton<CameraService>();
        services.AddSingleton<ICamera>(p => p.GetRequiredService<CameraService>());
        services.AddHostedService<CameraBackgroundService>();

        return services;
    }
}