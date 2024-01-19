using Grpc.Core;
using Grpc.Net.Client;
using Grpc.Net.Client.Configuration;
using System.Reactive.Linq;

namespace BMD.DeviceControl;
using BMDControlClient;

public static class Extension
{
    // public static IServiceCollection AddBmdGrpcClients(this IServiceCollection services, IConfiguration configuration)
    // {
    //
    //     var addr = configuration.GetSection("BmdGrpc").GetValue<string>("addr");
    //     if (addr is null)
    //     {
    //         throw new ArgumentException("BMD Grpc address can not be null.");
    //     }
    //
    //     var logFactory = LoggerFactory.Create(x =>
    //         x.AddConsole().AddFilter(l => l >= LogLevel.Error));
    //
    //     var grpcUri = new Uri(addr);
    //
    //     services.AddGrpc(options =>
    //     {
    //         options.MaxReceiveMessageSize = 16 * 1024 * 1024;
    //     });
    //
    //     var defaultMethodConfig = new MethodConfig
    //     {
    //         Names = { MethodName.Default },
    //         RetryPolicy = new RetryPolicy
    //         {
    //             MaxAttempts = 2,
    //             InitialBackoff = TimeSpan.FromMilliseconds(100),
    //             MaxBackoff = TimeSpan.FromMilliseconds(200),
    //             BackoffMultiplier = 2,
    //             RetryableStatusCodes = { StatusCode.Unavailable }
    //         }
    //     };
    //
    //     var channel = GrpcChannel.ForAddress(grpcUri, new GrpcChannelOptions
    //     {
    //         ServiceConfig = new ServiceConfig { MethodConfigs = { defaultMethodConfig } }
    //     });
    //     services.AddSingleton(new ScanArm.ScanArmClient(channel));
    //     services.AddSingleton(new ScanTable.ScanTableClient(channel));
    //     services.AddSingleton(new Scanning.ScanningClient(channel));
    //     services.AddSingleton(new Tube.TubeClient(channel));
    //     services.AddSingleton(new Status.StatusClient(channel));
    //
    //     // services.AddGrpcClient<ScanTable.ScanTableClient>(o => o.Address = grpcUri)
    //     //     .ConfigureChannel(o => 
    //     //         o.LoggerFactory = logFactory);
    //     // services.AddGrpcClient<ScanArm.ScanArmClient>(o => o.Address = grpcUri).ConfigureChannel(o => o.LoggerFactory = logFactory);
    //     // services.AddGrpcClient<Scanning.ScanningClient>(o => o.Address = grpcUri).ConfigureChannel(o => o.LoggerFactory = logFactory);
    //     // services.AddGrpcClient<Tube.TubeClient>(o => o.Address = grpcUri).ConfigureChannel(o => o.LoggerFactory = logFactory);
    //     // services.AddGrpcClient<Status.StatusClient>(o => o.Address = grpcUri).ConfigureChannel(o => o.LoggerFactory = logFactory);
    //
    //     return services;
    // }

    public static IServiceCollection AddFullBodyControlService(this IServiceCollection services)
    {
        services.AddGrpc(options =>
        {
            options.MaxReceiveMessageSize = 16 * 1024 * 1024;
        });
        services.AddSingleton<FullBodyDeviceControl>();
        services.AddHostedService<FullBodyDeviceControl>(provider =>
            provider.GetService<FullBodyDeviceControl>() ?? throw new InvalidOperationException());
        return services;
    }
}

public static class Helper
{
    /// <summary>Projects each element to an observable sequence, which is merged
    /// in the output observable sequence only if the previous projected observable
    /// sequence has completed.</summary>
    public static IObservable<TResult> ExhaustMap<TSource, TResult>(
        this IObservable<TSource> source,
        Func<TSource, IObservable<TResult>> function)
    {
        return Observable.Defer(() =>
        {
            int mutex = 0; // 0: not acquired, 1: acquired
            return source.SelectMany(item =>
            {
                // Attempt to acquire the mutex immediately. If successful, return
                // a sequence that releases the mutex when terminated. Otherwise,
                // return immediately an empty sequence.
                if (Interlocked.CompareExchange(ref mutex, 1, 0) == 0)
                    return function(item).Finally(() => Volatile.Write(ref mutex, 0));
                return Observable.Empty<TResult>();
            });
        });
    }

    public static bool IsSucceed(this CmdResp source)
    {
        return source.Code == 0;
    }
}