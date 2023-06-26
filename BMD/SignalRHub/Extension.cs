namespace BMD.SignalRHub;

public static class Extension
{
    public static IServiceCollection AddEventNotificatorService(this IServiceCollection services)
    {
        services.AddSingleton<EventNotificator>();
        return services;
    }
}