namespace BMD.His
{
    public static class Extension
    {
        public static IServiceCollection AddHisService(this IServiceCollection services)
        {
            services.AddSingleton<IHisService,FakeHisService>();
            return services;
        }
    }
}
