using System.Reactive.Linq;
using System.Runtime.CompilerServices;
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

        while (!token.IsCancellationRequested)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(50), cancellationToken: token);
            yield return await _device.GetDeviceStatus();
        }
    }
}