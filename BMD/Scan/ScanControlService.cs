using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using BMD.DeviceControl;
using BMD.SignalRHub;
using BMDControlClient;
using DataModel;
using LinqToDB;

namespace BMD.Scan;

[SignalRSubject("test")]
public record TestEvent
{
    public int Test { get; set; }
}

public class ScanControlService : IScanFlow
{
    private readonly FullBodyDeviceControl _deviceControl;
    private readonly EventNotificator _eventNotificator;
    private readonly ILogger<ScanControlService> _logger;
    private readonly IServiceProvider _serviceProvider;
    private readonly BehaviorSubject<BmdScanState> _scanState = new(new IdleState());

    private readonly Subject<((Guid, Guid), StartScanReq)> _startScanEvents = new();
    private readonly Subject<Guid> _pauseScanEvents = new();
    private readonly Subject<Guid> _resumeScanEvents = new();
    private readonly Subject<Guid> _stopEvents = new();


    public ScanControlService(FullBodyDeviceControl deviceControl, ILogger<ScanControlService> logger,
        EventNotificator eventNotificator, IServiceProvider serviceProvider)
    {
        _deviceControl = deviceControl;
        _logger = logger;
        _eventNotificator = eventNotificator;
        _serviceProvider = serviceProvider;

        _ScanStateStream().Subscribe(s =>
        {
            _scanState.OnNext(s);
            _logger.LogInformation("current scan state is {ScanState}", s);
        });

        RawImageDataStream().Subscribe(d =>
        {
            // _logger.LogInformation("row size: {ObjCount}, result: {XX}, scanId: {Id}", d.Item1.Count, d.Item2.Item1.Code, d.Item2.Item1.ScanId);
        });
    }

    private async Task UpsertScanProcess(BmdDb db, Guid scanId, double startPosition, CancellationToken token)
    {
        try
        {
            var hasProcess = await db.Process.ScanProcesses.AnyAsync(process => process.ScanId == scanId, token: token);
            await db.BeginTransactionAsync(token);
            if (hasProcess)
            {
                await db.Process.ScanProcesses
                    .Where(p => p.ScanId == scanId)
                    .SelectMany(p => db.Process.Processes.Where(pp => pp.Id == p.Id))
                    .Set(p => p.StartTime, DateTimeOffset.Now)
                    .Set(p => p.EndTime, value: null)
                    .Set(p => p.Status, value: null)
                    .UpdateAsync(token);
                
                await db.Process.ScanProcesses.Where(process => process.ScanId == scanId)
                    .Set(p => p.StartProsition, startPosition)
                    .Set(p => p.ResultCode, value: null)
                    .Set(p => p.ActualScanLength, value: null)
                    .UpdateAsync(token);
                
                return;
            }

            var processId = Guid.NewGuid();
            await db.InsertAsync(new ProcessSchema.Process
            {
                Id = processId,
                CreatedAt = DateTimeOffset.Now,
                StartTime = DateTimeOffset.Now,
                EndTime = null,
                Status = null,
                UpdateTime = DateTimeOffset.Now,
                Description = "ScanProcess"
            }, token: token);

            await db.InsertAsync(new ProcessSchema.ScanProcess
            {
                Id = processId,
                ScanId = scanId,
                StartProsition = startPosition,
                ActualScanLength = null,
                ResultCode = null
            }, token: token);

            await db.CommitTransactionAsync(token);

        }
        catch (Exception e)
        {
            await db.DisposeTransactionAsync();
            var ex = new Exception($"Failed to insert or update scan-process to db when starting scan({scanId})", e);
            throw ex;
        }
    }

    public async Task StartScan(Guid scanId, Guid reconId, StartScanReq scanParams, CancellationToken token)
    {
        if (_scanState.Value.IsBusy())
        {
            _logger.LogError("Unable to start scan, current state is {S}", _scanState.Value.ToString());
            throw new Exception("scan state is not idle, can't start new scan");
        }

        // insert or update scan-process to db
        var s = await _deviceControl.GetDeviceStatus(token);
        using var scope = _serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        await UpsertScanProcess(db, scanId, s.TablePosition, token);

        _startScanEvents.OnNext(((scanId, reconId), scanParams));
    }

    public async Task PauseCurrentScan(Guid scanId)
    {
        if (!_scanState.Value.IsScanning())
        {
            _logger.LogWarning("Ignore pause event, current state is {S}", _scanState.Value.ToString());
            return;
        }

        _pauseScanEvents.OnNext(scanId);
    }

    public async Task ResumeCurrentScan(Guid scanId)
    {
        if (!_scanState.Value.IsPaused())
        {
            _logger.LogWarning("Ignore resume scan event, current state is {S}", _scanState.Value.ToString());
            return;
        }

        _resumeScanEvents.OnNext(scanId);
    }

    public async Task StopCurrentScan(Guid scanId)
    {
        if (!_scanState.Value.IsBusy())
        {
            _logger.LogWarning("Ignore stop scan event, current state is {S}", _scanState.Value.ToString());
            return;
        }

        _stopEvents.OnNext(scanId);
    }

    public IObservable<(List<RawImageData>, ((Guid, RowScanFinished), StartScanReq))> RawImageDataStream()
    {
        return OneRawImageDataStream();
    }

    public IObservable<RowScanFinished> RowScanFinishedEvents()
    {
        return _deviceControl.RowScanFinishedObservable;
    }

    public IObservable<ScanResult> ScanResultEvents()
    {
        return _deviceControl.ScanResultObservable;
    }

    private IObservable<(List<RawImageData>, ((Guid, RowScanFinished), StartScanReq))> OneRawImageDataStream()
    {
        var x = _startScanEvents.Select(p =>
        {
            var ((scanId, reconId), scanParams) = p;
            return _deviceControl.ImageDataObservable
                .Window(_deviceControl.RowScanFinishedObservable)
                .Select(s =>
                    // todo: need to reverse array if the arm move direction is positive(right to left)
                    s.Aggregate(new List<RawImageData>(), (acc, curr) =>
                        {
                            acc.Add(curr);
                            return acc;
                        })
                        .Zip(_deviceControl.RowScanFinishedObservable
                            .Take(1)
                            .Select(r => (reconId, r))
                            .Zip(Observable.Return(scanParams))
                        )
                )
                .Concat()
                .TakeUntil(_deviceControl.ScanResultObservable);
        }).Switch();
        return x.Publish().RefCount();
    }

    private IObservable<BmdScanState> _ScanStateStream()
    {
        var heartbeat = _deviceControl.DeviceStatusObservable
            .Window(TimeSpan.FromMilliseconds(500))
            .Select(w =>
            {
                var i = w.Count();
                return i;
            })
            .Switch()
            .StartWith(1).Publish().RefCount();

        // when scan exception happened, we need to stop the scan
        var start =
            _startScanEvents.Select(s =>
            {
                var ((scanId, reconId), scanReq) = s;
                var s1 = Observable.FromAsync(async () =>
                    {
                        var resp = await _deviceControl.StartScan(scanReq);
                        // todo: notify the start result to the caller(subject.onNext)
                        return resp.IsSucceed() switch
                        {
                            true => new ScanningState { ReconId = reconId, ScanId = scanId },
                            _ => new StartFailed { ReconId = reconId, ScanId = scanId } as BmdScanState
                        };
                    })
                    .StartWith(new StartingState { ScanId = scanId, ReconId = reconId })
                    .Catch((Exception e) =>
                    {
                        _logger.LogError("Start scan failed: {E}", e.Message);
                        return Observable.Return(new StartFailed { ReconId = reconId, ScanId = scanId });
                    })
                    // .Do(s => _logger.LogInformation("s1 state: {S}", s))
                    .Publish().RefCount();

                var s2 = s1.Where(state => state.IsScanning());
                var pause = s2.Select(state =>
                {
                    return _pauseScanEvents.Select(_ => Observable.FromAsync(async () =>
                    {
                        var resp = await _deviceControl.PauseScan(new PauseScanReq());
                        _logger.LogInformation("pause resp: {R}", resp);
                        return resp.IsSucceed() switch
                        {
                            true => new PausedState { ScanId = state.ScanId, ReconId = state.ReconId },
                            _ => state
                        };
                    })).Switch();
                }).Merge().Publish().RefCount();

                var resume = pause.Where(state => state.IsPaused()).Select(state =>
                {
                    return _resumeScanEvents
                        .Select(_ => Observable.FromAsync(async () =>
                        {
                            var resp = await _deviceControl.ResumeScan(new ResumeScanReq());
                            return resp.IsSucceed() switch
                            {
                                true => new ScanningState { ScanId = state.ScanId, ReconId = state.ReconId },
                                _ => state
                            };
                        })).Switch();
                }).Switch().Publish().RefCount();


                var stop = s1
                    .Where(state => state.IsBusy())
                    .Select(state => _stopEvents.Select(_ => Observable.FromAsync(async () =>
                        {
                            var resp = await _deviceControl.CancelScan(new CancelScanReq());
                            return resp.IsSucceed() switch
                            {
                                true => new WaitingMachineStopState { ScanId = state.ScanId, ReconId = state.ReconId },
                                _ => state
                            };
                        })).Switch()
                    )
                    .Switch();

                var finish = _deviceControl.ScanResultObservable
                    .Take(1)
                    //todo: need timeout when waiting for finished events
                    // .Timeout(TimeSpan.FromSeconds(1))
                    .Select(r =>
                    {
                        // code -1 means user stopped the scan
                        if (r.Code is 0 or -1)
                        {
                            return new ScanSucceedState { ReconId = reconId, ScanId = scanId } as BmdScanState;
                        }

                        return new ScanFailedState
                        {
                            ReconId = reconId,
                            ScanId = scanId,
                            Code = r.Code,
                            ErrMsg = "Scan failed"
                        };
                    });

                return s1
                    .Merge(pause).Merge(resume).Merge(stop).Merge(finish)
                    .WithLatestFrom(
                        heartbeat.Select(i => i == 0 ? throw new Exception("Lost connection to device") : i))
                    .Select(tuple => tuple.First)
                    .Catch((Exception e) =>
                    {
                        _logger.LogError("Error while scanning({ScanId}): {E}", scanId, e.Message);

                        return Observable.Return(new ScanFailedState
                        {
                            ReconId = reconId,
                            ScanId = scanId,
                            Code = -999,
                            ErrMsg = e.Message
                        });
                    });
            });

        var x = start.Switch().StartWith(new IdleState());
        return x;
    }

    public IObservable<BmdScanState> ScanStateStream()
    {
        return _scanState;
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
                var ((scanId, reconId), scanReq) = s;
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
                    return _resumeScanEvents.Select(_ => new ScanState
                            { ScanId = scanId, CurrentScanState = CurrentScanState.Resuming })
                        .Select(_ => Observable.FromAsync(async () =>
                        {
                            var resp = await _deviceControl.ResumeScan(new ResumeScanReq());
                            return resp.IsSucceed() switch
                            {
                                true => state with { CurrentScanState = CurrentScanState.Scanning },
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
                    true => new ScanState { ScanId = scanId, CurrentScanState = CurrentScanState.Stopping },
                    _ => new ScanState { ScanId = scanId, CurrentScanState = CurrentScanState.Scanning }
                };
            }).Catch((Exception e) =>
            {
                _logger.LogError("Stop scan error: {Msg}, {Trace}", e.Message, e.StackTrace);

                return Observable.Return(new ScanState
                {
                    ScanId = Guid.Empty,
                    CurrentScanState = CurrentScanState.Idle
                });
            })
        );

        var finish = _deviceControl.ScanResultObservable
            .Select(r => Observable.Return(new ScanState
                { ScanId = Guid.Parse(r.ScanId), CurrentScanState = CurrentScanState.Idle }));

        return start.Merge(stop).Merge(finish).Switch();
    }
}