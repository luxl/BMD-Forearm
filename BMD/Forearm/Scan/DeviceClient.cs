using System.Reactive.Linq;

namespace BMD.Forearm.Scan
{
    public class DeviceClient(IConfiguration config, ILogger<DeviceClient> logger)
    {
        public HttpClient GetDeviceClient()
        {
            var defClient = new HttpClient
            {
                BaseAddress = new Uri(config.GetValue<string>("BmdDetectorHost") ?? throw new ArgumentNullException(nameof(config), "BmdDetectorHost is null"))
            };
            return defClient;
        }

        public IObservable<bool> HeartBeatOb => 
            Observable
                .Interval(TimeSpan.FromSeconds(1))
                .SelectMany(_ => Observable.FromAsync(async c =>
                {
                    try
                    {
                        using var client = GetDeviceClient();
                        var result = await client.GetAsync("/api/heartbeat", c);
                        return true;
                    }
                    catch (Exception e)
                    {
                        logger.LogError(e.Message);
                        return false;
                    }
                }));

        public async Task<DetectorReturn> DoDetect(DetectorInit initParam, CancellationToken cancel)
        {
            using var client = GetDeviceClient();

            var result = await client.PostAsJsonAsync("/api/vid/detector/do", initParam, cancel);

            if (!result.IsSuccessStatusCode)
            {
                var error = await result.Content.ReadAsStringAsync(cancel);
                throw new Exception($"DoDetect client http failed with code {result.StatusCode} and message : {error}");
            }

            var output = await result.Content.ReadAsByteArrayAsync(cancel);
            var t = MessagePack.MessagePackSerializer.Deserialize<dynamic>(output, cancellationToken: cancel);
            return MessagePack.MessagePackSerializer.Deserialize<DetectorReturn>(output, cancellationToken: cancel);
        }

        public async Task StopDetect(CancellationToken cancel)
        {
            using var client = GetDeviceClient();

            var result = await client.PostAsync("/api/detector/close", null, cancellationToken: cancel);

            if (!result.IsSuccessStatusCode)
            {
                var error = await result.Content.ReadAsStringAsync(cancel);
                throw new Exception($"DoDetect client http failed with code {result.StatusCode} and message : {error}");
            }
        }
    }
}
