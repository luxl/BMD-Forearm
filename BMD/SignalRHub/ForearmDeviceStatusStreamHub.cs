using BMD.Forearm.Scan;
using Microsoft.AspNetCore.SignalR;
using System.Runtime.CompilerServices;

namespace BMD.SignalRHub;

public class ForeDeviceStatusStreamHub(DeviceClient device) : Hub
{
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
        var t = device.HeartBeatOb.ToAsyncEnumerable().WithCancellation(token);
        await foreach (var s in t)
        {
            yield return s;
        }
    }
}