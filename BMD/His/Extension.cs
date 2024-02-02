using HIS;

namespace BMD.His
{
    public static class Extension
    {
       
        public static IServiceCollection AddHisService(this IServiceCollection services)
        {
            services.AddSingleton<IHisService,HisService>();
            services.AddHISClient<HisClient>();
            return services;
        }

        public static async Task<IServiceProvider> InitHisServiceAsync(this IServiceProvider appService)
        {
            var hisService = appService.GetRequiredService<IHisService>();

            await hisService.InitializeAsync();
            return appService;
        }
    }
}
