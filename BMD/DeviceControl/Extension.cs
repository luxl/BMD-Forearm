namespace BMD.DeviceControl;
using BMDControlClient;

public static class Extension
{
    public static IServiceCollection AddBmdGrpcClients(this IServiceCollection services, IConfiguration configuration)
    {

        var addr = configuration.GetSection("BmdGrpc").GetValue<string>("addr");
        if (addr is null)
        {
            throw new ArgumentException("BMD Grpc address can not be null.");
        }

        var grpcUri = new Uri(addr);
        services.AddGrpcClient<ScanTable.ScanTableClient>(o => o.Address = grpcUri).EnableCallContextPropagation();
        services.AddGrpcClient<ScanArm.ScanArmClient>(o => o.Address = grpcUri).EnableCallContextPropagation();
        services.AddGrpcClient<Scanning.ScanningClient>(o => o.Address = grpcUri).EnableCallContextPropagation();
        services.AddGrpcClient<Tube.TubeClient>(o => o.Address = grpcUri).EnableCallContextPropagation();
        services.AddGrpcClient<Status.StatusClient>(o => o.Address = grpcUri).EnableCallContextPropagation();

        return services;
    }
}