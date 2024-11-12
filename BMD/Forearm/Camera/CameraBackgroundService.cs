namespace BMD.Forearm.Camera;

public class CameraBackgroundService(CameraService cameraService): BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await cameraService.Run(stoppingToken);
            }
            catch (Exception e)
            {
                // continue;
            }
        }
    }
}