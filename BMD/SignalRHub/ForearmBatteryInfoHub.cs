using BMD.Forearm.Battery;
using Microsoft.AspNetCore.SignalR;

namespace BMD.SignalRHub;

public class ForearmBatteryInfoHub(BatteryService batteryService): Hub
{
    public IAsyncEnumerable<BatteryInfo> ForearmBatteryInfo(CancellationToken token)
    {
        return batteryService.BatteryInfoSubject.ToAsyncEnumerable();
    }
}