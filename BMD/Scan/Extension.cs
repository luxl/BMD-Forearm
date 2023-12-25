namespace BMD.Scan;

public static class Extension
{
    public static IServiceCollection AddScanControlService(this IServiceCollection services)
    {
        services.AddSingleton<IRawDataSaver, Kev351dwDataSaver>();
        services.AddSingleton<IScanFlow, ScanControlService>();
        services.AddSingleton<ScanEventPusher>();
        services.AddSingleton<ScanDataHandler>();
        services.AddSingleton<ScanReqCreator>();
        return services;
    }
}