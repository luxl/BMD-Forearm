using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using BMD.DeviceControl;
using BMD.SignalRHub;
using BMDControlClient;

namespace BMD.Scan;

[SignalRSubject("test")]
public record TestEvent
{
    public int Test { get; set; }
}

public class ScanControlService: IScanFlow
{
    private readonly FullBodyDeviceControl _deviceControl;
    private readonly EventNotificator _eventNotificator;
    private readonly ILogger<ScanControlService> _logger;
    private readonly BehaviorSubject<ScanState> _scanState = new(new ScanState
    {
        ScanId = Guid.Empty,
        CurrentScanState = CurrentScanState.Idle
    });

    private readonly Subject<(Guid, StartScanReq)> _startScanEvents = new();
    private readonly Subject<Guid> _pauseScanEvents = new();
    private readonly Subject<Guid> _resumeScanEvents = new ();
    private readonly Subject<Guid> _stopEvents = new();
    

    public ScanControlService(FullBodyDeviceControl deviceControl, ILogger<ScanControlService> logger, EventNotificator eventNotificator)
    {
        _deviceControl = deviceControl;
        _logger = logger;
        _eventNotificator = eventNotificator;
        // _deviceControl.ImageDataObservable.Subscribe(d => { Console.WriteLine("get image data");});
        ScanFlow().Subscribe(s =>
        {
            _scanState.OnNext(s);
            _logger.LogInformation("current scan state is {ScanState}", s.CurrentScanState);
        }, exception =>
        {
            _logger.LogCritical("scan control observable error: {Exp}!", exception);
        });

        RawImageDataStream().Subscribe(d =>
        {
            _logger.LogInformation("row size: {ObjCount}, result: {XX}, scanId: {Id}", d.Item1.Count, d.Item2.Item1.Code, d.Item2.Item1.ScanId);
        });
    }

    public async Task  Mock()
    {
        await _eventNotificator.Notify(new TestEvent { Test = 8 });
    }

    public void StartScan(Guid scanId, StartScanReq scanParams)
    {
        if (_scanState.Value.CurrentScanState != CurrentScanState.Idle)
        {
            throw new Exception("scan state is not idle, can't start new scan");
        }

        _startScanEvents.OnNext((scanId, scanParams));
    }

    public void PauseCurrentScan(Guid scanId)
    {
        if (_scanState.Value.CurrentScanState == CurrentScanState.Idle)
        {
            // return if not scanning
            return;
        }
        _pauseScanEvents.OnNext(scanId);
    }

    public void ResumeCurrentScan(Guid scanId)
    {
        if (_scanState.Value.CurrentScanState == CurrentScanState.Idle)
        {
            // return if not scanning
            return;
        }
        _resumeScanEvents.OnNext(scanId);
    }

    public void StopCurrentScan(Guid scanId)
    {
        if (_scanState.Value.CurrentScanState == CurrentScanState.Idle)
        {
            // return if not scanning
            return;
        }
        _stopEvents.OnNext(scanId);
    }

    public IObservable<(List<RawImageData>, (RowScanFinished, StartScanReq))> RawImageDataStream()
    {
        return RawImageData();
    }

    public IObservable<RowScanFinished> RowScanFinishedEvents()
    {
        return _deviceControl.RowScanFinishedObservable;
    }

    public IObservable<ScanResult> ScanResultEvents()
    {
        return _deviceControl.ScanResultObservable;
    }

    private IObservable<(List<RawImageData>, (RowScanFinished, StartScanReq))> RawImageData()
    {
        var x = _startScanEvents.Select(p =>
        {
            var (scanId, scanParams) = p;
            return _deviceControl.ImageDataObservable
                .Window(_deviceControl.RowScanFinishedObservable)
                .Select(s =>
                    // todo: need to reverse array if the arm move direction is positive(right to left)
                    s.Aggregate(new List<RawImageData>(), (acc, curr) =>
                        {
                            acc.Add(curr);
                            return acc;
                        })
                        .Zip(_deviceControl.RowScanFinishedObservable.Take(1).Zip(Observable.Return(scanParams)))
                    )
                .Concat()
                .TakeUntil(_deviceControl.ScanResultObservable)
                ;
        }).Switch();
        return x.Publish().RefCount();
    }

    private IObservable<ScanState> ScanFlow()
    {
        var heartbeat = _deviceControl.DeviceStatusObservable
            .Window(TimeSpan.FromMilliseconds(500))
            .Select(w => w.Count())
            .Merge()
            .Select(i =>
            {
                if (i == 0)
                {
                    throw new Exception("Lost connection to device");
                }

                return i;
            }).Publish().RefCount();
        
        // when scan exception happened, we need to stop the scan
        var start =
            _startScanEvents.Select(s =>
            {
                var (scanId, scanReq) = s;
                var s1 = Observable.FromAsync(async () =>
                {
                    var resp = await _deviceControl.StartScan(scanReq);
                    return resp.IsSucceed() switch
                    {
                        true => new ScanState { ScanId = scanId, CurrentScanState = CurrentScanState.Scanning },
                        _ => new ScanState { ScanId = scanId, CurrentScanState = CurrentScanState.Idle }
                    };
                }).Publish().RefCount();

                var s2 = s1.Where(state => state.CurrentScanState == CurrentScanState.Scanning);
                var pause = s2.Select(state =>
                {
                    return _pauseScanEvents.Select(_ => Observable.FromAsync(async () =>
                    {
                        var resp = await _deviceControl.PauseScan(new PauseScanReq());
                        return resp.IsSucceed() switch
                        {
                            true => new ScanState { ScanId = scanId, CurrentScanState = CurrentScanState.Paused },
                            _ => state
                        };
                    })).Switch();
                }).Switch().Publish().RefCount();
                
                var resume = pause.Where(state => state.CurrentScanState == CurrentScanState.Paused).Select(state =>
                {
                    return _resumeScanEvents.Select(_ => new ScanState{ScanId = scanId, CurrentScanState = CurrentScanState.Resuming} )
                        .Select(_ => Observable.FromAsync(async () =>
                        {
                            var resp = await _deviceControl.ResumeScan(new ResumeScanReq());
                            return resp.IsSucceed() switch
                            {
                                true => state with{CurrentScanState = CurrentScanState.Scanning},
                                _ => state
                            };
                        })).Switch();
                }).Switch().Publish().RefCount();
                
                return s1.Merge(pause).Merge(resume)
                    .CombineLatest(heartbeat)
                    .Select(tuple => tuple.First)
                    .Catch((Exception e) =>
                    {
                        _logger.LogError("Error when scanning({ScanId}): {E}", scanId, e.Message);
                        
                        return Observable.Return(new ScanState
                        {
                            ScanId = Guid.Empty,
                            CurrentScanState = CurrentScanState.Idle
                        });
                    });
            });
        
        var stop = _stopEvents.Select(scanId => Observable.FromAsync(async () =>
            {
                var resp = await _deviceControl.CancelScan(new CancelScanReq());
                return resp.IsSucceed() switch
                {
                    true => new ScanState{ScanId = scanId, CurrentScanState = CurrentScanState.Stopping},
                    _ => new ScanState{ScanId = scanId, CurrentScanState = CurrentScanState.Scanning}
                };
            }).Catch((Exception e) =>
            {
                _logger.LogError( "Stop scan error: {Msg}, {Trace}", e.Message, e.StackTrace);
                
                return Observable.Return(new ScanState
                {
                    ScanId = Guid.Empty,
                    CurrentScanState = CurrentScanState.Idle
                });
            })
        );

        var finish = _deviceControl.ScanResultObservable
                .Select(r => Observable.Return(new ScanState { ScanId = Guid.Parse(r.ScanId), CurrentScanState = CurrentScanState.Idle }));

        return start.Merge(stop).Merge(finish).Switch();
    }
}