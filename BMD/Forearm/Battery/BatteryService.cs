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
                Console.WriteLine("battery com port: {0}", port);
                using var messenger = new BatteryMessenger(port);
                messenger.Connect();

                var voltage = await messenger.GetTotalVoltage();
                Console.WriteLine($"voltage: {voltage}");

                // var basicInfo = await messenger.GetBasicInfo();
                // var errInfo = await messenger.GetErrorInfo();
                // Console.WriteLine(basicInfo);
                // Console.WriteLine(errInfo);
                // BatteryInfoSubject.OnNext(new BatteryInfo
                // {
                //     BasicInfo = basicInfo,
                //     ErrorInfo = errInfo
                // });
            }
            catch (Exception e)
            {
                Console.WriteLine("battery com port read or write failed: {0}", e.Message);
                // ignore
                await Task.Delay(TimeSpan.FromSeconds(3), token);
            }

        }
    }
}