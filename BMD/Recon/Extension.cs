using BMD.Scan;

namespace BMD.Recon;

public static class Extension
{
    public static IServiceCollection AddReconService(this IServiceCollection services)
    {
        services.AddSingleton<IReconExecutor, MockReconExecutor>();
        
        services.AddSingleton<IReconFlow, ReconService>(r =>
        {
            var scan = r.GetService<IScanFlow>() ?? throw new InvalidOperationException();
            var recon = r.GetService<IReconExecutor>() ?? throw new InvalidOperationException();
            return new ReconService(scan, recon);
        });
        return services;
    }
}