namespace BMD.Image;

public static class Extension
{
    public static IServiceCollection AddImageQueryService(this IServiceCollection services)
    {
        services.AddScoped<ImageQueryService>();
        return services;
    }
}