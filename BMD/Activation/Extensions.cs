namespace BMD.Activation
{
    public static class Extensions
    {
        public static IServiceCollection AddFingerprintService(this IServiceCollection services)
        {
            services.AddSingleton<IFingerprint, FullBodyFingerprint>();
            return services;
        }
        
        public static IServiceCollection AddActivationService(this IServiceCollection services)
        {
            services.AddSingleton<ActivationService>();
            services.AddHostedService<ActivationService>(provider => provider.GetRequiredService<ActivationService>());
            //services.AddSingleton<IAuthorizationHandler, NeedActivatedHandler>();

            /*            services.AddAuthorization(options =>
                        {
                            options.AddPolicy("ActivatedOnly",
                                policy => {
                                    policy.Requirements.Add(new ActivationRequirement());
                                });
                        });*/
            return services;
        }

        public static async void InitActivationService(this IServiceProvider service)
        {
            //await service.GetRequiredService<IFingerprint>().CalculateFingerprint();
//            _ = service.GetRequiredService<ActivationService>();
            // return app;
        }
    }
}
