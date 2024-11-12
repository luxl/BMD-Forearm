namespace BMD.Forearm.Led;

public class LedBackgroundService(LedService ledService): BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await ledService.Run(stoppingToken);
    }
}