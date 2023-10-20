using BMD.Analysis.AnalysisType;

namespace BMD.Analysis;

public static class Extension
{
    public static IServiceCollection AddAnalysisService(this IServiceCollection services)
    {
        services.AddSingleton<AnalysisScheduler>();
        services.AddSingleton<AnalysisStatePusher>();
        services.AddSingleton<AnalysisCmdRunner>();
        services.AddScoped<TenYearFractureAnalysis>();
        return services;
    }
}