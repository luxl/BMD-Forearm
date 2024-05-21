using System.Threading.Channels;
using BMD.Activation;

namespace BMD.DeviceControl;

public enum FullBodyConnState
{
    Connected,
    Disconnected
}

public class FullBodyDevConnectStateHandler(ChannelReader<FullBodyConnState> _channelReader, FullBodyDeviceControl fullBodyDeviceControl, IFingerprint fingerprint, ILogger<FullBodyDevConnectStateHandler> _logger): BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            var state = await _channelReader.ReadAsync(stoppingToken);
            switch (state)
            {
                case FullBodyConnState.Connected:
                    try
                    {
                        await fullBodyDeviceControl.TurnOnDeviceIfNeeded(stoppingToken);
                        await fingerprint.CalculateFingerprint();
                    }
                    catch (Exception e)
                    {
                        _logger.LogError("{E}", e.ToString());
                    }

                    break;
                case FullBodyConnState.Disconnected:
                default:
                    break;
            }
        }
    }
}