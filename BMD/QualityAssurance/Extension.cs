namespace BMD.QualityAssurance;

public static class Extension
{
    public static IServiceCollection AddQaService(this IServiceCollection services)
    {
        services.AddSingleton<IQaService, FullBodyQaService>();
        services.AddSingleton<FullBodyQaReportService>();
        return services;
    }
}