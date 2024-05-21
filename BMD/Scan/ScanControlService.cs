using System.Buffers.Binary;
using BMD.DeviceControl;
using BMD.SignalRHub;
using BMDControlClient;
using DataModel;
using LinqToDB;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using System.Runtime.InteropServices;
using BMD.Recon;
using DataModel.Types.Scan;

namespace BMD.Scan;

[SignalRSubject("test")]
public record TestEvent
{
    public int Test { get; set; }
}

public class ScanControlService : IScanFlow
{
    private readonly FullBodyDeviceControl _deviceControl;
    //private readonly EventNotificator _eventNotificator;
    private readonly ILogger<ScanControlService> _logger;
    private readonly IServiceProvider _serviceProvider;
    private readonly BehaviorSubject<BmdScanState> _scanState = new(new WaitingStartScanState());
    private readonly BehaviorSubject<TableMovingState> _tableMovingState = new(new WaitingAutoPositionState());
    private readonly IObservable<(List<RawImageData>, ((Guid, RowScanFinished), StartScanReq))> _oneRowRawData;
    private readonly bool _isSimulator;

    private readonly Subject<((Guid, Guid), StartScanReq)> _startScanEvents = new();
    private readonly Subject<Guid> _pauseScanEvents = new();
    private readonly Subject<Guid> _resumeScanEvents = new();
    private readonly Subject<Guid> _stopEvents = new();
    private readonly Subject<(Guid, string)> _autoPosEvents = new();
    private readonly Subject<Guid> _resetEvents = new();


    public ScanControlService(FullBodyDeviceControl deviceControl, ILogger<ScanControlService> logger,
        IServiceProvider serviceProvider, IConfiguration config)
    {
        _deviceControl = deviceControl;
        _logger = logger;
        //_eventNotificator = eventNotificator;
        _serviceProvider = serviceProvider;
        _oneRowRawData = OneRowImageDataStream();
        _isSimulator = BMD.Utils.IsUseSimulator(config);

        InitScanStateStream().Subscribe(s =>
        {
            _scanState.OnNext(s);
            _logger.LogInformation("current scan state is {ScanState}", s);
        }, e =>
        {
            _logger.LogError("ScanStateStream error which should never happen: {E}", e);
        });
        InitTableMovingStateStream().Subscribe(s => _tableMovingState.OnNext(s));
    }

    private static async Task UpdateStudyStartDateIfNotExist(BmdDb db, Guid scanId)
    {
        await using var transaction = await db.BeginTransactionAsync();
        try
        {
            var q = from protocolScan in db.Scan.ProtocolScans
                join studyProtocol in db.Protocol.StudyProtocols on protocolScan.ProtocolId equals studyProtocol
                    .ProtocolId
                join studyProcess in db.Process.StudyProcesses on studyProtocol.StudyId equals studyProcess.StudyId
                join process in db.Process.Processes on studyProcess.Id equals process.Id 
                where protocolScan.ScanId == scanId
                select process;
            await q.Where(p => p.StartTime == null).UpdateAsync(prev => new ProcessSchema.Process
            {
                Id = prev.Id,
                CreatedAt = prev.CreatedAt,
                StartTime = DateTimeOffset.Now,
                EndTime = prev.EndTime,
                UpdateTime = prev.UpdateTime,
                Status = prev.Status,
                Description = prev.Description
            });
            
            await transaction.CommitAsync();
        }
        catch (Exception e)
        {
            var ex = new Exception("Failed update study start time", e);
            throw ex;
        }
    }

    private static async Task UpsertScanProcess(BmdDb db, Guid scanId, double startPosition, CancellationToken token)
    {
        await using var transaction = await db.BeginTransactionAsync(token);
        try
        {
            var hasProcess = await db.Process.ScanProcesses.AnyAsync(process => process.ScanId == scanId, token: token);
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

                await transaction.CommitAsync(token);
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

            await transaction.CommitAsync(token);

        }
        catch (Exception e)
        {
            var ex = new Exception($"Failed to insert or update scan-process to db when starting scan({scanId})", e);
            throw ex;
        }
    }

    private async Task DoAutoPrepareXYPosition(Guid scanId, string scanType)
    {
        var (xPos, yPos) = scanType switch
        {
            // test position
            // "OrthostaticSpine" or "LateralSpine" => (330, 1220),
            // "FullBody" or "SmallAnimal" or "Kid" => (330, 1370),
            // "LeftFemur" => (330, 1220),
            // "RightFemur" => (330, 1220),
            // "LeftForearm" => (330, 1370),
            // "RightForearm" => (330, 1220),
            // "LeftHand" => (330, 1220),
            // "RightHand" => (330, 1370),
            
            // real position
            "OrthostaticSpine" or "LateralSpine" or "WaterModel" => (300, 1220),
            "FullBody" or "SmallAnimal" or "Kid" => (325 - 25, 1800 + 60),
            "LeftFemur" or "AtypicalFemurFracture" => (225, 950),
            "RightFemur" => (425, 950),
            "LeftForearm" => (125, 1075),
            "RightForearm" => (125, 1060),
            "LeftHand" => (125, 1035),
            "RightHand" => (125, 1035),
            "LeftOrthopedicKnee" or "OrthopedicKnee" => (225, 650),
            "RightOrthopedicKnee" => (425, 650),
            "LeftOrthopedicHip" or "OrthopedicHip" => (225, 950),
            "RightOrthopedicHip" => (425, 950),
            _ => throw new ArgumentException($"unknown scan type: {scanType}")
        };
        _logger.LogInformation("xPos: {X}, yPos{Y}", xPos, yPos);
        var xRespTask = _deviceControl.MoveScanArmAndWait(xPos);
        var yRespTask = _deviceControl.MoveScanTableAndWait(yPos);
        var resps = await Task.WhenAll(xRespTask, yRespTask);
        Console.WriteLine(resps[0].IsSucceed());
        if (!resps[0].IsSucceed())
        {
            throw new Exception($"move x to pos failed with code {resps[0].Code}");
        }

        if (!resps[1].IsSucceed())
        {
            throw new Exception($"move y to pos failed with code {resps[1].Code}");
        }
    }

    public async Task ResetTable(Guid scanId)
    {
        var x = await GetCurrentState();
        if (x.IsBusy())
        {
            _logger.LogError("Unable to reset table, current state is {S}", x.ToString());
            throw new Exception($"device is busy({x})");
        }
        _resetEvents.OnNext(scanId);
    }

    public async Task AutoPrepareXYPosition(Guid scanId, string scanType)
    {
        var x = await GetCurrentState();
        if (x.IsBusy())
        {
            _logger.LogError("Unable to auto position, current state is {S}", x.ToString());
            throw new Exception($"device is busy({x})");
        }
        _autoPosEvents.OnNext((scanId, scanType));
    }
    
    // private OriginPoint _getReconOriginPoint(StartScanReq scanParam)
    // {
    //     var scanType = Enum.Parse<ScanType>(scanParam.ScanType);
    //     return Scan.Utils.IsHeadToFootScan(scanType) switch
    //     {   
    //         true => new OriginPoint
    //         {
    //             X = scanParam.RowScanPositions.Last().XEndPos < scanParam.RowScanPositions.Last().XStartPos ? 
    //                 scanParam.RowScanPositions.Last().XEndPos: scanParam.RowScanPositions.Last().XStartPos,
    //             Y = scanParam.RowScanPositions.Last().YPos
    //         },
    //         _ => new OriginPoint
    //         {
    //             X = scanParam.RowScanPositions.First().XEndPos,
    //             Y = scanParam.RowScanPositions.First().YPos
    //         },
    //     };
    // }

    public async Task StartScan(Guid scanId, Guid reconId, StartScanReq scanParams, CancellationToken token)
    {
        _logger.LogInformation("get start scan request, scan-id: {ScanId}, recon-id: {ReconId}", scanId, reconId);
        var x = await GetCurrentState();
        if (x.IsBusy())
        {
            _logger.LogError("Unable to start scan, current state is {S}", x.ToString());
            throw new Exception("scan state is not idle, can't start new scan");
        }
        
        // stop bmd machine scan if it is not in 'idle' state
        var s = await _deviceControl.GetDeviceStatus(token);
        if (s.Scan.State != "idle")
        {
            await _deviceControl.CancelScan(new CancelScanReq());
        }
        
        // check device power, turn on if it is off
        await _deviceControl.TurnOnDeviceIfNeeded(token);
        
        // insert or update scan-process to db
        var tablePosition = s.Table?.TablePosition;
        using var scope = _serviceProvider.CreateScope();
        await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        await UpsertScanProcess(db, scanId, tablePosition ?? 0.0, token);
        _logger.LogInformation("upsert scan process into db succeed");
        
        // // update arm-start-position and table-start-position to db
        // try
        // {
        //     var origin = _getReconOriginPoint(scanParams);
        //     await db.GetTable<ScanSchema.Scan>()
        //         .Where(scan => scan.Id == scanId)
        //         .Set(scan => scan.ArmStartPosition, origin.X)
        //         .Set(scan => scan.TableStartPosition, origin.Y)
        //         .UpdateAsync(token);
        // }
        // catch (Exception e)
        // {
        //     _logger.LogError("Failed to update arm-start-position and table-start-position to db: {E}", e.Message);
        // }

        
        // insert study start time if it is null
        await UpdateStudyStartDateIfNotExist(db, scanId);

        _startScanEvents.OnNext(((scanId, reconId), scanParams));
    }

    private Task<BmdScanState> GetCurrentState()
    {
        return Task.FromResult(_scanState.Value);
    }

    public async Task PauseCurrentScan(Guid scanId)
    {
        var x = await GetCurrentState();

        if (!x.IsScanning())
        {
            _logger.LogWarning("Ignore pause event, current state is {S}", x.ToString());
            return;
        }

        _pauseScanEvents.OnNext(scanId);
    }

    public async Task ResumeCurrentScan(Guid scanId)
    {
        var x = await GetCurrentState();

        if (!x.IsPaused())
        {
            _logger.LogWarning("Ignore resume scan event, current state is {S}", x.ToString());
            return;
        }

        _resumeScanEvents.OnNext(scanId);
    }

    public async Task StopCurrentScan(Guid scanId)
    {
        var x = await GetCurrentState();

        if (!x.IsBusy())
        {
            _logger.LogWarning("Ignore stop scan event, current state is {S}", x.ToString());
            return;
        }

        _stopEvents.OnNext(scanId);
    }

    public IObservable<(List<RawImageData>, ((Guid, RowScanFinished), StartScanReq))> OneRowRawImageDataStream()
    {
        return _oneRowRawData;
    }

    public IObservable<RowScanFinished> RowScanFinishedEvents()
    {
        return _deviceControl.RowScanFinishedObservable;
    }

    public IObservable<ScanResult> ScanResultEvents()
    {
        return _deviceControl.ScanResultObservable;
    }

    /// <summary>
    /// raw data of one row scan, it can be used to do recon for this row
    /// </summary>
    /// <returns></returns>
    private IObservable<(List<RawImageData>, ((Guid, RowScanFinished), StartScanReq))> OneRowImageDataStream()
    {
        var x = _startScanEvents.Select(p =>
        {
            var ((scanId, reconId), scanParams) = p;
            return _deviceControl.ImageDataObservable
                .Window(_deviceControl.RowScanFinishedObservable)
                .Select(s =>
                    s.Aggregate(new List<RawImageData>(), (acc, curr) =>
                        {
                            if (_isSimulator)
                            {
                                acc.Add(curr);
                                return acc;
                            }
                            
                            // validate check-sum
                            var x = curr.Data.Span;
                            var z = MemoryMarshal.Cast<byte, ushort>(x[32..]);
                            ushort sum = 0;
                            for (int i = 0; i < z.Length - 1; i++)
                            {
                                sum += z[i];
                            }

                            if (sum == z[^1])
                            {
                                acc.Add(curr);
                            }
                            else
                            {
                                _logger.LogWarning("found invalidate check-sum, this data is corrupted, ignore it");
                            }
                            return acc;
                        })
                        .Zip(_deviceControl.RowScanFinishedObservable
                            .Take(1)
                            .Select(r => (reconId, r))
                            .Zip(Observable.Return(scanParams))
                        )
                )
                .Merge()
                // .TakeUntil(_deviceControl.ScanResultObservable)
                ;
        }).Switch();
        return x.Publish().RefCount();
    }

    private IObservable<BmdScanState> InitScanStateStream()
    {
        var heartbeat =
            _deviceControl
                .DeviceStatusObservable
                .Window(TimeSpan.FromMilliseconds(500))
                .Select(w =>
                {
                    var i = w.Count();
                    return i;
                })
                .Switch()
                .StartWith(1)
                .Publish()
                .RefCount();



        // when scan exception happened, we need to stop the scan
        var start =
            _startScanEvents.Select(s =>
            {
                var ((scanId, reconId), scanReq) = s;
                var s1 =
                    Observable
                        .FromAsync(async () =>
                        {
                            var resp = await _deviceControl.StartScan(scanReq);
                            // todo: notify the start result to the caller(subject.onNext)
                            if (!resp.IsSucceed())
                            {
                                _logger.LogError($"Start scan failed: {resp.Code}, {resp.Desc}");
                                return new StartFailed { ReconId = reconId, ScanId = scanId } as BmdScanState;
                            }

                            return new ScanningState { ReconId = reconId, ScanId = scanId };
                        })
                        .StartWith(new StartingState { ScanId = scanId, ReconId = reconId })
                        .Catch((Exception e) =>
                        {
                            _logger.LogError($"Start scan failed: {e.Message}");
                            return Observable.Return(new StartFailed { ReconId = reconId, ScanId = scanId });
                        })
                        // .Do(s => _logger.LogInformation("s1 state: {S}", s))
                        .Publish()
                        .RefCount();

                var s2 = s1.Where(state => state.IsScanning());
                var pause =
                    s2
                        .Select(state =>
                        {
                            // while pausing, we can stop scan, so we need to handle this
                            return _pauseScanEvents.Select(_ => Observable.FromAsync(async () =>
                            {
                                var resp = await _deviceControl.PauseScan(new PauseScanReq());
                                _logger.LogInformation($"pause resp: {resp}");
                                return resp.IsSucceed() switch
                                {
                                    true => new PausingState { ScanId = state.ScanId, ReconId = state.ReconId },
                                    _ => state
                                };
                            }).Concat(Observable.FromAsync(async () =>
                            {
                                // pause scan takes time, usually within 10s(depends on scan width and speed)
                                // query machine state every 100ms until it is paused
                                var tryCount = 500;
                                while (tryCount > 0)
                                {
                                    var status = await _deviceControl.GetDeviceStatus(null);
                                    if (status.Scan.State is "paused" or "idle")
                                    {
                                        return new PausedState { ScanId = state.ScanId, ReconId = state.ReconId } as BmdScanState;
                                    }

                                    await Task.Delay(TimeSpan.FromMilliseconds(20));
                                    tryCount--;
                                }

                                throw new Exception("pause scan timeout");
                            })).Amb(_deviceControl.ScanResultObservable
                                .Take(1)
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
                                }))
                            ).Switch();
                        })
                        .Merge()
                        .Publish()
                        .RefCount();

                var resume =
                    pause
                        .Where(state => state.IsPaused())
                        .Select(state =>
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
                                }))
                                .Switch();
                        })
                        .Switch()
                        .Publish()
                        .RefCount();

                var stop = s1
                    .Where(state => state.IsBusy())
                    .Select(state => _stopEvents.Select(_ => Observable.FromAsync(async () =>
                            {
                                var resp = await _deviceControl.CancelScan(new CancelScanReq());
                                return resp.IsSucceed() switch
                                {
                                    true => new WaitingMachineStopState
                                        { ScanId = state.ScanId, ReconId = state.ReconId },
                                    _ => state
                                };
                            })
                        )
                        .Switch()
                    )
                    .Switch();

                var finish = _deviceControl.ScanResultObservable
                    .Take(1)
                    //todo: need timeout when waiting for finished events, when waiting stop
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
                    }).Publish().RefCount();
                
                return s1
                    .Merge(pause)
                    .Merge(resume)
                    .Merge(stop)
                    .Merge(finish)
                    .WithLatestFrom(
                        heartbeat.Select(i => i == 0 ? throw new Exception("Lost connection to device") : i))
                    .Select(tuple => tuple.First)
                    .Catch((Exception e) =>
                    {
                        _logger.LogError("Error while scanning({ScanId}): {E}", scanId, e.Message);

                        return Observable.FromAsync(async () =>
                        {
                            try
                            {
                                await _deviceControl.CancelScan(new CancelScanReq());
                            }
                            catch (Exception exception)
                            {
                                _logger.LogError(
                                    $"Exception happened in ScanStream:{e.Message}, try to cancel scan, but another exception happened: {exception.Message}");
                            }
                            return new ScanFailedState
                            {
                                ReconId = reconId,
                                ScanId = scanId,
                                Code = -999,
                                ErrMsg = e.Message
                            };
                        });
                    });
            });

        var x =
            start
                .Switch();
        return x.StartWith(new WaitingLocatingState()).Retry();
    }

    public IObservable<BmdScanState> ScanStateStream()
    {
        return _scanState;
    }

    public IObservable<TableMovingState> TableMovingStateStream()
    {
        return _tableMovingState;
    }

    private IObservable<TableMovingState> InitTableMovingStateStream()
    {
        var resetTable = _resetEvents.Select(p =>
        {
            return Observable.FromAsync(async () =>
                {
                    _logger.LogInformation("begin resetting...");
                    var xRespTask = _deviceControl.ResetScanArm();
                    var yRespTask = _deviceControl.ResetScanTable();
                    var resps = await Task.WhenAll(xRespTask, yRespTask);
                    if (!resps[0].IsSucceed())
                    {
                        throw new Exception($"move x to pos failed with code {resps[0].Code}");
                    }

                    if (!resps[1].IsSucceed())
                    {
                        throw new Exception($"move y to pos failed with code {resps[1].Code}");
                    }

                    return new ResetDoneState{ScanId = p} as TableMovingState;
                })
                .Timeout(TimeSpan.FromSeconds(100))
                .StartWith(new ResettingState{ScanId = p})
                .GroupBy(p => p.ScanId)
                .Switch()
                .Catch((Exception e) =>
                {
                    _logger.LogError("reset table failed: {E}", e.Message);
                    return Observable.Return(new ResetFailedState{ScanId = p});
                });
        }).Switch().Publish().RefCount();

        var autoPosition = _autoPosEvents.Select(p =>
        {
            var (scanId, scanType) = p;
            var s = Observable.FromAsync(async () =>
                {
                    Console.WriteLine("准备自动定位...");
                    await DoAutoPrepareXYPosition(p.Item1, p.Item2);
                    Console.WriteLine("自动定位完成");
                    return new AutoPositionDoneState{ScanId = scanId} as TableMovingState;
                })
                .StartWith(new AutoPositioningState
                {
                    ScanId = scanId
                })
                .Timeout(TimeSpan.FromSeconds(30))
                .GroupBy(p => p.ScanId)
                .Switch()
                .Catch((Exception e) =>
                {
                    _logger.LogError("auto position failed: {Message}", e.Message);
                    return Observable.Return(new AutoPositionFailed{ScanId = scanId});
                });
            return s;
        }).Switch().Publish().RefCount();
        return resetTable.Merge(autoPosition).StartWith(new WaitingAutoPositionState());
    }
}