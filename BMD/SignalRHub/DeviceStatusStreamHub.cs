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
    }

    public override Task OnConnectedAsync()
    {
        Console.WriteLine("status hub created");

        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        Console.WriteLine("status hub unsubscribed");

        return base.OnDisconnectedAsync(exception);
    }

    public async IAsyncEnumerable<DeviceStatus> DeviceStatus([EnumeratorCancellation] CancellationToken token)
    {
        Console.WriteLine("device status function called");
        var t = _device.DeviceStatusObservable.ToAsyncEnumerable().WithCancellation(token);
        await foreach (var s in t)
        {
            yield return s;
        }
    }
}