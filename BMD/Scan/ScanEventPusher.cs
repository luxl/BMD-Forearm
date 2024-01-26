using BMD.SignalRHub;
using BMDControlClient;
using DataModel;
using LinqToDB;
using System.Linq.Dynamic.Core;
using System.Reactive.Linq;

namespace BMD.Scan;

[SignalRSubject("scan-result")]
public record ScanResultEvent
{
    public Guid ScanId;
    public int Code;
    public string? Description;
}

[SignalRSubject("server-scan-state")]
public record ServerScanState
{
    public required string ScanId;
    public required string State;
}

[SignalRSubject("server-table-moving-state")]
public record ServerTableMovingState
{
    public required string ScanId;
    public required string State;
}

public class ScanEventPusher
{
    private readonly EventNotificator _notificator;
    private readonly IScanFlow _scanService;
    private readonly ILogger<ScanEventPusher> _logger;
    private readonly IServiceProvider _serviceProvider;

    public ScanEventPusher(EventNotificator notificator, IScanFlow scanService, ILogger<ScanEventPusher> logger,
        IServiceProvider serviceProvider)
    {
        _notificator = notificator;
        _scanService = scanService;
        _logger = logger;
        _serviceProvider = serviceProvider;

        _scanService.ScanResultEvents().Subscribe(async result =>
        {
            //todo: update database
            using var scope = _serviceProvider.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
            await UpdateScanProcess(db, result);

            await _notificator.Notify(new ScanResultEvent
            {
                ScanId = Guid.Parse(result.ScanId),
                Code = result.Code,
                Description = ""
            });
        });

        // server scan state pusher, state will be pushed every 100ms or when changed
        var x = Observable
            .Interval(TimeSpan.FromMilliseconds(100))
            .CombineLatest(_scanService.ScanStateStream())
            .Select((tuple => tuple.Second));

        x.Subscribe(async state =>
        {
            // Console.WriteLine(state);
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
        
        // table moving state pusher
        var tableStateStream = Observable
            .Interval(TimeSpan.FromMilliseconds(200))
            .CombineLatest(_scanService.TableMovingStateStream())
            .Select((tuple => tuple.Second));
        tableStateStream.Subscribe(async state =>
        {
            try
            {
                await _notificator.Notify(new ServerTableMovingState
                {
                    ScanId = state.ScanId.ToString(),
                    State = TableMovingStateToString(state)
                });
            }
            catch (Exception e)
            {
                _logger.LogError("send table move state error: {E}", e.Message);
            }
        });
    }

    private string TableMovingStateToString(TableMovingState state)
    {
        return state switch
        {
            AutoPositionDoneState => "auto-position-done",
            WaitingAutoPositionState => "waiting-auto-position",
            AutoPositioningState => "auto-positioning",
            AutoPositionFailed => "auto-position-failed",
            ResettingState => "resetting",
            ResetDoneState => "reset-done",
            ResetFailedState => "reset-failed",
            _ => throw new ArgumentOutOfRangeException(nameof(state), state, null)
        };
    }

    private static string BmdScanStateToString(BmdScanState state)
    {
        return state switch
        {
            WaitingLocatingState => "waiting-locating",
            WaitingStartScanState => "waiting-start-scan",
            StartingState => "starting",
            StartFailed => "start-failed",
            ScanningState => "scanning",
            PausingState => "pausing",
            PausedState => "paused",
            WaitingMachineStopState => "waiting-stop",
            ScanSucceedState => "succeed",
            ScanFailedState => "failed",
            _ => throw new ArgumentOutOfRangeException(nameof(state), $"unknown BmdScanState {state.GetType()}")
        };
    }

    private async Task UpdateScanProcess(BmdDb db, ScanResult scanResult)
    {
        try
        {
            await db.BeginTransactionAsync();
            await db.Process.ScanProcesses
                .Where(p => p.ScanId.ToString() == scanResult.ScanId)
                .Set(process => process.ResultCode, scanResult.Code)
                .UpdateAsync();

            await db.Process.ScanProcesses
                .Where(p => p.ScanId.ToString() == scanResult.ScanId)
                .SelectMany(p => db.Process.Processes.Where(pp => pp.Id == p.Id))
                .Set(process => process.EndTime, DateTimeOffset.Now)
                .Set(process => process.Status, "Scan Completed")
                .UpdateAsync();
            await db.CommitTransactionAsync();
        }
        catch (Exception e)
        {
            await db.DisposeTransactionAsync();
            _logger.LogError("Error when updating scan-process table when scan({Id}) finished: {E}", scanResult.ScanId,
                e.ToString());
        }
    }
}