namespace BMD.Forearm.Led;

public static class Extension
{
    public static IServiceCollection AddLedService(this IServiceCollection services)
    {
        services.AddSingleton<LedService>();
        services.AddHostedService<LedBackgroundService>();
        
        return services;
    }
}