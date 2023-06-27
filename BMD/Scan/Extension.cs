namespace BMD.Scan;

public static class Extension
{
    public static IServiceCollection AddScanControlService(this IServiceCollection services)
    {
        services.AddSingleton<ScanControlService>();
        return services;
    }
}