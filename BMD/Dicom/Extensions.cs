using BMD.Activation;

namespace BMD.Dicom
{
    public static class Extensions
    {
        public static IServiceCollection AddDicomService(this IServiceCollection services)
        {
            services.AddScoped<IDicomService, DicomService>();

            return services;
        }
    }
}
