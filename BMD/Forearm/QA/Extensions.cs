namespace BMD.Forearm.QA
{
    public static class Extensions
    {
        public static IServiceCollection AddForearmQaService(this IServiceCollection services)
        {
            services.AddSingleton<ForearmQaService>();

            return services;
        }

    }
}
