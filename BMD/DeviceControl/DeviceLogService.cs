using System.Text;

namespace BMD.DeviceControl;

public class DeviceLogService
{
    private readonly FullBodyDeviceControl _fullBodyDevice;
    private readonly ILogger<DeviceLogService> _logger;

    public DeviceLogService(FullBodyDeviceControl fullBodyDevice, ILogger<DeviceLogService> logger)
    {
        _fullBodyDevice = fullBodyDevice;
        _logger = logger;

        _fullBodyDevice.DeviceLogObservable.Subscribe((v) =>
        {
            var e = Encoding.ASCII;
            _logger.LogInformation(e.GetString(v.Data.Span));

        }, (e) =>
        {
            _logger.LogError(e.Message);
        });
    }
}