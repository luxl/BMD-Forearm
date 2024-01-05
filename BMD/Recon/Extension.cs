namespace BMD.Recon;

public static class Extension
{
        public static IServiceCollection AddReconService(this IServiceCollection services)
        {
                // services.AddSingleton<IReconExecutor, FakeImageReconExecutor>();
                services.AddSingleton<IReconExecutor, ReconExecutor>();

                services.AddSingleton<IReconFlow, ReconService>();

                services.AddSingleton<IReconFlow, ReconService>();

                services.AddSingleton<IReconFlow, ReconService>();

                services.AddSingleton<IReconFlow, ReconService>();

                // var push = new ImagePusher(services.BuildServiceProvider().GetService<IReconFlow>(), services.BuildServiceProvider().GetService<EventNotificator>());

                services.AddSingleton<ImagePusher>();
                return services;
        }
}