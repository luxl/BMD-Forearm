using System.Threading.Channels;
using BMD.Activation;

namespace BMD.DeviceControl;

public enum FullBodyConnState
{
    Connected,
    Disconnected
}

public class FullBodyDevConnectStateHandler(ChannelReader<FullBodyConnState> _channelReader, IFingerprint fingerprint): BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            var state = await _channelReader.ReadAsync(stoppingToken);
            switch (state)
            {
                case FullBodyConnState.Connected:
                    await fingerprint.CalculateFingerprint();
                    break;
                default:
                    break;
            }
        }
    }
}