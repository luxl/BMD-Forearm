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
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        return base.OnDisconnectedAsync(exception);
    }

    public async IAsyncEnumerable<DeviceStatus> DeviceStatus([EnumeratorCancellation] CancellationToken token)
    {
        var t = _device.DeviceStatusObservable.ToAsyncEnumerable().WithCancellation(token);
        await foreach (var s in t)
        {
            yield return s;
        }
    }
}