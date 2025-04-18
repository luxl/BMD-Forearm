namespace BMD.Forearm.Battery;

public static class Extension
{
    public static IServiceCollection AddBatteryService(this IServiceCollection services)
    {
        services.AddSingleton<BatteryService>();
        services.AddHostedService<BatteryBackgroundService>();

        return services;
    }
}