namespace BMD.Recon;

public static class Extension
{
    public static IServiceCollection AddReconService(this IServiceCollection services, IConfiguration config)
    {
        if (BMD.Utils.IsUseSimulator(config))
        {
            services.AddSingleton<IReconExecutor, FakeImageReconExecutor>();
        }
        else
        {
            services.AddSingleton<IReconExecutor, ReconExecutor>();
        }
        
        services.AddSingleton<IReconFlow, ReconService>();

        // var push = new ImagePusher(services.BuildServiceProvider().GetService<IReconFlow>(), services.BuildServiceProvider().GetService<EventNotificator>());

        services.AddSingleton<ImagePusher>();
        return services;
    }
}