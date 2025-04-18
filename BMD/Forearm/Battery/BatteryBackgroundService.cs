namespace BMD.Forearm.Battery;

public class BatteryBackgroundService(BatteryService batteryService): BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await batteryService.Run(stoppingToken);
    }
}