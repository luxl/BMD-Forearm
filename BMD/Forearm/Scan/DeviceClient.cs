//using Refit;

namespace BMD.Forearm.Scan
{
    public class DeviceClient
    {
        public HttpClient Client { get; }

        public DeviceClient(IConfiguration config, HttpClient client)
        {
            var bmdDeviceHost = config.GetValue<string>("BmdDetectorHost") ?? throw new ArgumentNullException(nameof(config), "BmdDetectorHost is null");
            client.BaseAddress = new Uri(bmdDeviceHost);
            Client = client;
        }

        public async Task<DetectorReturn> DoDetect(DetectorInit initParam, CancellationToken cancel)
        {
            var result = await Client.PostAsJsonAsync("/api/detector/do", initParam, cancel);

            if (!result.IsSuccessStatusCode)
            {
                var error = await result.Content.ReadAsStringAsync(cancel);
                throw new Exception($"DoDetect client http failed with code {result.StatusCode} and message : {error}");
            }

            var output = await result.Content.ReadAsByteArrayAsync(cancel);
            return MessagePack.MessagePackSerializer.Deserialize<DetectorReturn>(output);
        }

        public async Task StopDetect(CancellationToken cancel)
        {
            var result = await Client.PostAsJsonAsync("/api/detector/close", cancel);

            if (!result.IsSuccessStatusCode)
            {
                var error = await result.Content.ReadAsStringAsync(cancel);
                throw new Exception($"DoDetect client http failed with code {result.StatusCode} and message : {error}");
            }
        }
    }
}
