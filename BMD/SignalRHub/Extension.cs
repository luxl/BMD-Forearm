namespace BMD.SignalRHub;

public static class Extension
{
    public static IServiceCollection AddEventNotificatorService(this IServiceCollection services)
    {
        services.AddSingleton<EventNotificator>();
        services.AddSingleton<IPushImage, BmdImageNotificator>();
        services.AddSingleton<IPushVideo, BmdVideoPusher>();

        return services;
    }
}