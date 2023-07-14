using System.Reactive.Linq;
using System.Reactive.Threading.Tasks;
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

[SignalRSubject("server-scan-state")]
public record ServerScanState
{
    public string ScanId;
    public string State;
}

public class ScanEventPusher
{
    private readonly EventNotificator _notificator;
    private readonly IScanFlow _scanService;
    private readonly ILogger<ScanEventPusher> _logger;

    public ScanEventPusher(EventNotificator notificator, IScanFlow scanService, ILogger<ScanEventPusher> logger)
    {
        _notificator = notificator;
        _scanService = scanService;
        _logger = logger;

        _scanService.ScanResultEvents().Subscribe(async result =>
        {
            await _notificator.Notify(new ScanResultEvent
            {
                ScanId = Guid.Parse(result.ScanId),
                Code = result.Code,
                Description = ""
            });
        });
        
        var x = Observable
            .Interval(TimeSpan.FromMilliseconds(500))
            .CombineLatest(_scanService.ScanStateStream())
            .Select((tuple => tuple.Second));

        x.Subscribe(async state =>
        {
            try
            {
                await _notificator.Notify(new ServerScanState
                {
                    ScanId = state.ScanId.ToString(),
                    State = BmdScanStateToString(state)
                });
            }
            catch (Exception e)
            {
                _logger.LogError("send server scan state error: {E}", e.Message);
            }
        });
    }

    private string BmdScanStateToString(BmdScanState state)
    {
        return state switch
        {
            IdleState => "idle",
            StartingState => "starting",
            StartFailed => "start-failed",
            ScanningState => "scanning",
            PausedState => "paused",
            WaitingMachineStopState => "waiting-stop",
            ScanSucceedState => "succeed",
            ScanFailedState => "failed",
            _ => throw new ArgumentOutOfRangeException()
        };
    }
}