using System.Reactive.Linq;
using System.Runtime.CompilerServices;
using System.Threading.Channels;
using BMD.DeviceControl;
using BMDControlClient;
using Google.Protobuf.WellKnownTypes;
using Microsoft.AspNetCore.SignalR;

namespace BMD.SignalRHub;

public class DeviceStatusStreamHub:Hub
{
    private readonly FullBodyDeviceControl _device;

    public DeviceStatusStreamHub(FullBodyDeviceControl device)
    {
        _device = device;
        Console.WriteLine("status hub created");
    }

    public async IAsyncEnumerable<DeviceStatus> DeviceStatus([EnumeratorCancellation] CancellationToken token)
    {
        // var x = Observable.Interval(TimeSpan.FromMilliseconds(50))
        //     .SelectMany( _ =>
        //     {
        //         return Observable.FromAsync(async () => await _device.GetDeviceStatus());
        //     })
        //     .Retry()
        //     .ToAsyncEnumerable();
        // await foreach (var s in x.WithCancellation(token))
        // {
        //     
        //     yield return s;
        // }

        var t = _device.DeviceStatusObservable.ToAsyncEnumerable().WithCancellation(token);
        await foreach (var s in t)
        {
            yield return s;
        }

        // while (!token.IsCancellationRequested)
        // {
        //     await Task.Delay(TimeSpan.FromMilliseconds(50), cancellationToken: token);
        //     yield return await _device.GetDeviceStatus();
        // }
    }

    // public ChannelReader<DeviceStatus> DeviceStatus(CancellationToken token)
    // {
    //     var channel = Channel.CreateBounded<DeviceStatus>(4);
    //     _ = WriteItemAsync(channel.Writer, token);
    //     return channel.Reader;
    // }
    //
    // private async Task WriteItemAsync(ChannelWriter<DeviceStatus> writer, CancellationToken token)
    // {
    //     Exception localException = null;
    //     try
    //     {
    //         while (!token.IsCancellationRequested)
    //         {
    //             token.ThrowIfCancellationRequested();
    //             var s = await _device.GetDeviceStatus(token: token);
    //             await writer.WriteAsync(s, token);
    //
    //             // Use the cancellationToken in other APIs that accept cancellation
    //             // tokens so the cancellation can flow down to them.
    //             await Task.Delay(TimeSpan.FromMilliseconds(50), token);
    //         }
    //     }
    //     catch (Exception ex)
    //     {
    //         localException = ex;
    //     }
    //     finally
    //     {
    //         Console.WriteLine("client disconnected from status hub");
    //         writer.Complete(localException);
    //     }
    // }
}