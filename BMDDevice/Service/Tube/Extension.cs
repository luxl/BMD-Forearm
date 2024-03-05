namespace BMD.Forearm.Tube;

public static class Extension
{
    public static IServiceCollection AddTubePortControlService(this IServiceCollection services)
    {
        services.AddSingleton<ITubePortControl<TubePayload>, TubePortControl>();
        return services;
    }
}