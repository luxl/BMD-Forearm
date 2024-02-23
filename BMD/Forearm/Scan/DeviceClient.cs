using System.Reactive.Linq;

namespace BMD.Forearm.Scan
{
    public class DeviceClient
    {
        private readonly IServiceScopeFactory scopeFactory;
        private readonly ILogger<DeviceClient> logger;
        private readonly IConfiguration config;

        public DeviceClient(IConfiguration config, IServiceScopeFactory scopeFactory, ILogger<DeviceClient> logger)
        {
            this.logger = logger;
            this.scopeFactory = scopeFactory;
            this.config = config;
        }

        public HttpClient GetDeviceClient()
        {
            var defClient = new HttpClient();
            defClient.BaseAddress = new Uri(config.GetValue<string>("BmdDetectorHost") ?? throw new ArgumentNullException(nameof(config), "BmdDetectorHost is null"));
            return defClient;
        }

        public IObservable<bool> HeartBeatOb
        {
            get => Observable.Interval(TimeSpan.FromSeconds(1)).SelectMany(_ => Observable.FromAsync(async c =>
            {
                try
                {
                    using var client = GetDeviceClient();
                    var result = await client.GetAsync("/api/heartbeat", c);
                    return true;
                }
                catch (Exception e)
                {
                    logger.LogError("{}", e.Message);
                    return false;
                }
            }));
        }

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
            var t = MessagePack.MessagePackSerializer.Deserialize<dynamic>(output);
            return MessagePack.MessagePackSerializer.Deserialize<DetectorReturn>(output);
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
