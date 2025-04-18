using System.Reactive.Subjects;

namespace BMD.Forearm.Battery;

public class BatteryService(IConfiguration configuration, ILogger<BatteryService> logger)
{
    public Subject<BatteryInfo> BatteryInfoSubject { get; } = new();

    public async Task Run(CancellationToken token)
    {
        while (!token.IsCancellationRequested)
        {
            try
            {
                var port = configuration.GetSection("Battery").GetValue<string>("ComPort");
                if (port == String.Empty)
                {
                    logger.LogWarning("No battery com port configured, quit reading battery info");
                    return;
                }
                using var messenger = new BatteryMessenger(port);
                messenger.Connect();

                var basicInfo = await messenger.GetBasicInfo();
                var errInfo = await messenger.GetErrorInfo();
                BatteryInfoSubject.OnNext(new BatteryInfo
                {
                    BasicInfo = basicInfo,
                    ErrorInfo = errInfo
                });
                await Task.Delay(TimeSpan.FromSeconds(2), token);
            }
            catch (Exception e)
            {
                // ignore
                await Task.Delay(TimeSpan.FromSeconds(3), token);
            }

        }
    }
}