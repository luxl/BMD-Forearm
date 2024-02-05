using Grpc.Core;
using Grpc.Net.Client;
using Grpc.Net.Client.Configuration;
using System.Reactive.Linq;
using System.Threading.Channels;

namespace BMD.DeviceControl;
using BMDControlClient;

public static class Extension
{
    public static IServiceCollection AddFullBodyControlService(this IServiceCollection services)
    {
        services.AddGrpc(options =>
        {
            options.MaxReceiveMessageSize = 16 * 1024 * 1024;
        });
        services.AddSingleton(Channel.CreateBounded<FullBodyConnState>(new BoundedChannelOptions(8)));
        services.AddSingleton(svc => svc.GetRequiredService<Channel<FullBodyConnState>>().Reader);
        services.AddSingleton(svc => svc.GetRequiredService<Channel<FullBodyConnState>>().Writer);
        
        services.AddHostedService<FullBodyDevConnectStateHandler>();
        services.AddSingleton<FullBodyDeviceControl>();
        services.AddHostedService<FullBodyDeviceControl>(provider =>
            provider.GetService<FullBodyDeviceControl>() ?? throw new InvalidOperationException());
        services.AddSingleton<DeviceLogService>();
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