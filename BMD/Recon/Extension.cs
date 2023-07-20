using BMD.Scan;
using BMD.SignalRHub;

namespace BMD.Recon;

public static class Extension
{
    public static IServiceCollection AddReconService(this IServiceCollection services)
    {
        // services.AddSingleton<IReconExecutor, MockReconExecutor>();
        services.AddSingleton<IReconExecutor, FakeImageReconExecutor>();

        
        services.AddSingleton<IReconFlow, ReconService>();
        
        // var push = new ImagePusher(services.BuildServiceProvider().GetService<IReconFlow>(), services.BuildServiceProvider().GetService<EventNotificator>());

        services.AddSingleton<ImagePusher>();
        return services;
    }
}