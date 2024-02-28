using BMD.DeviceControl;
using BMD.Forearm.Scan;
using BMDControlClient;
using Microsoft.AspNetCore.SignalR;
using System.Runtime.CompilerServices;

namespace BMD.SignalRHub;

public class ForeDeviceStatusStreamHub : Hub
{
    private readonly DeviceClient _device;

    public ForeDeviceStatusStreamHub(DeviceClient device)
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

    public async IAsyncEnumerable<bool> DeviceStatus([EnumeratorCancellation] CancellationToken token)
    {
        var t = _device.HeartBeatOb.ToAsyncEnumerable().WithCancellation(token);
        await foreach (var s in t)
        {
            yield return s;
        }
    }
}