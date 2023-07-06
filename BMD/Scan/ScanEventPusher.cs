using BMD.Recon;
using BMD.SignalRHub;

namespace BMD.Scan;

[SignalRSubject("scan-result")]
public record ScanResultEvent
{
    public Guid ScanId;
    public int Code;
    public string Description;
}

public class ScanEventPusher
{
    private readonly EventNotificator _notificator;
    private readonly IScanFlow _scanService;

    public ScanEventPusher(EventNotificator notificator, IScanFlow scanService)
    {
        _notificator = notificator;
        _scanService = scanService;

        _scanService.ScanResultEvents().Subscribe(async result =>
        {
            await _notificator.Notify(new ScanResultEvent
            {
                ScanId = Guid.Parse(result.ScanId),
                Code = result.Code,
                Description = ""
            });
        });
    }
}