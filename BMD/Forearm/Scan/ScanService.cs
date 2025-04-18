using BMD.Forearm.Tool;
using BMD.Scan;
using BMD.SignalRHub;
using DataModel;
using LinqToDB;
using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;

namespace BMD.Forearm.Scan
{
    public class ScanService : IForearmScanService
    {
        private readonly Subject<(Guid ScanId, Guid ReconId, DetectorInit ScanInitParam)> startScanSubject = new();

        private readonly Subject<Unit> stopScanSubject = new();
        private readonly ILogger<ScanService> logger;
        private readonly IServiceProvider serviceProvider;
        private readonly DeviceClient deviceClient;
        private readonly EventNotificator notificator;

        public IObservable<IObservable<(Guid ScanId, Guid ReconId, DetectorReturn Result)>> ScanDataOb { get; }
        public IObservable<BmdScanState> ScanStateOb { get; }

        public ScanService(ILogger<ScanService> logger, IServiceProvider serviceProvider, DeviceClient deviceClient, EventNotificator notificator)
        {
            this.logger = logger;
            this.serviceProvider = serviceProvider;
            this.deviceClient = deviceClient;
            this.notificator = notificator;

            var stateAndDataOb = GetScanStateAndDataOb();
            // stateAndDataOb.Subscribe();

            ScanStateOb =
                stateAndDataOb.SelectMany(s => s.StateOb
                    .Catch<BmdScanState, Exception>(e =>
                    {
                        logger.LogError($"scanStateOb error : {e.Message}");
                        return Observable.Empty<BmdScanState>();
                    }));
            ScanStateOb.Subscribe();  // make observable hot
            
            ScanDataOb =
                stateAndDataOb.Select(s => s.DataOb)
                //这里不能 catch 会下层流（比如qa）会不知道失败了，其实更合理的是用 result 加一个状态管理
                /*                .SelectMany(s => s.DataOb.Catch<(Guid ScanId, Guid ReconId, DetectorReturn Result), Exception>(e =>
                                {
                                    logger.LogError($"ScanDataOb error : {e.Message}");
                                    return Observable.Empty<(Guid ScanId, Guid ReconId, DetectorReturn Result)>();
                                }))*/
                .Do(v => logger.LogInformation("ScanDataOb"))
                .Publish()
                .RefCount();
            ScanDataOb.Subscribe(); // make observable hot

            //scanStateOb.Subscribe(s => Debug.WriteLine($"update state : {s}"));
            //ScanDataOb.Subscribe(s => Debug.WriteLine($"data for scan id : {s.ScanId} reconId : {s.ReconId}"));

            SubscribeScanStateNotificator();
            SubscribeScanStopEvent();
        }

        private IObservable<(
            IObservable<BmdScanState> StateOb,
            IObservable<(Guid ScanId, Guid ReconId, DetectorReturn Result)> DataOb)>
            GetScanStateAndDataOb()
            => startScanSubject
                .SelectMany(p =>
                {
                    var initOb = InitScan(p.ScanId, p.ReconId, p.ScanInitParam);

                    var dataOb = Observable.FromAsync(async c =>
                    {
                        // stop any previous scan
                        await deviceClient.StopDetect(c);
                        var result = await deviceClient.DoDetect(p.ScanInitParam, c);
                        return (p.ScanId, p.ReconId, result);
                    })
                    .TakeUntil(stopScanSubject)
                    .Publish().RefCount();

                    var scanStateTmp = new BmdScanState
                    {
                        ScanId = p.ScanId,
                        ReconId = p.ReconId
                    };

                    var stateOb =
                        Observable.Return<BmdScanState>(scanStateTmp.ToStartState())
                        .Concat(Observable.Return(scanStateTmp.ToScanningState())                            
                            .SelectMany(s =>
                            {
                                var arr = new BmdScanState[] { s, s, s, s, s };
                                return Observable.Concat(arr.Select(Observable.Return));
                            })
                            .Delay(TimeSpan.FromMilliseconds(5))
                        )
                        .Concat(
                            initOb
                            .Select(_ => scanStateTmp.ToScanningState())
                            .SelectMany(s =>
                            {
                                var arr = new BmdScanState[] {s, s};
                                Console.WriteLine("initOb in concat");
                                return Observable.Concat(arr.Select(Observable.Return));
                            })
                            .Delay(TimeSpan.FromMilliseconds(5))
                        //.CatchReuturnFail(scanStateTmp)
                        )
                        .Concat(
                            dataOb
                            .Select(_ => scanStateTmp.ToScanningState())
                            .Do(_ => Console.WriteLine("Scanning state after data"))
                        //.CatchReuturnFail(scanStateTmp)
                        )
                        .Concat(Observable.Return(scanStateTmp.ToScanSucceedState()))
                        .CatchReuturnFail(scanStateTmp)
                        .TakeUntil(stopScanSubject.Select(_ => scanStateTmp.ToStopState()))
                        .Publish().RefCount();

                    return
                        Observable
                            .Return((stateOb, dataOb));
                }).Publish().RefCount();

        private void SubscribeScanStateNotificator()
            =>
                ScanStateOb
                .Do(s => Console.WriteLine($"try notify {s.GetType().FullName}"))
                .SelectMany(s => Observable.FromAsync(c => notificator.NotifyScanState(s)))
                .Subscribe();

        private void SubscribeScanStopEvent()
        =>
            stopScanSubject
                .Do(_ => logger.LogInformation("try stop scan"))
                .SelectMany(_ => Observable.FromAsync(async c =>
                {
                    Console.WriteLine("stopping");
                    await deviceClient.StopDetect(c);
                }))
                .Do(_ => logger.LogInformation("stop scan done"))
                .Catch<Unit, Exception>(e =>
                {
                    logger.LogError($"stop detector failed with msg {e.Message}");
                    return Observable.Empty<Unit>();
                })
                .Subscribe();

        private static async Task UpdateScanProcess(BmdDb db, Guid scanId, CancellationToken token)
        {
            await db.Process.ScanProcesses
                .Where(p => p.ScanId == scanId)
                .SelectMany(p => db.Process.Processes.Where(pp => pp.Id == p.Id))
                .Set(p => p.StartTime, DateTimeOffset.Now)
                .Set(p => p.EndTime, value: null)
                .Set(p => p.Status, value: null)
                .UpdateAsync(token);

            await db.Process.ScanProcesses.Where(process => process.ScanId == scanId)
                .Set(p => p.ResultCode, value: null)
                .UpdateAsync(token);
        }

        private static async Task InsertScanProcess(BmdDb db, Guid scanId, CancellationToken token)
        {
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
                StartProsition = 0,
                ResultCode = null
            }, token: token);
        }

        private static async Task SaveScanProcess(BmdDb db, Guid scanId, CancellationToken token)
        {
            using var trans = await db.BeginTransactionAsync(token);
            try
            {
                var hasProcess = await db.Process.ScanProcesses.AnyAsync(process => process.ScanId == scanId, token: token);
                if (hasProcess)
                {
                    await UpdateScanProcess(db, scanId, token);
                }
                else
                {
                    await InsertScanProcess(db, scanId, token);
                }
                await trans.CommitAsync(token);
            }
            catch (Exception e)
            {
                await trans.RollbackAsync(token);
                var ex = new Exception($"Failed to insert or update scan-process to db when starting scan({scanId})", e);
                throw ex;
            }
        }

        public IObservable<Unit> InitScan(Guid scanId, Guid reconId, DetectorInit scanInitParam)
         => Observable.Using(serviceProvider.CreateScope, scope => Observable.FromAsync(async c =>
         {
             logger.LogInformation("InitScan, scan-id: {S}, recon-id: {R}", scanId, reconId);
             await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
             await SaveScanProcess(db, scanId, c);
             logger.LogInformation("upsert scan process into db succeed");
         })).Publish().RefCount();

        public async Task StartScan(Guid scanId, Guid reconId, DetectorInit scanInitParam, CancellationToken token)
        {
            logger.LogInformation("Get start scan request, scan-id: {S}, recon-id: {R}", scanId, reconId);
            using var scope = serviceProvider.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
            await SaveScanProcess(db, scanId, token);
            logger.LogInformation("save scan process into db succeed");

            startScanSubject.OnNext((scanId, reconId, scanInitParam));
        }

        public Task StopCurrentScan(Guid scanId)
        {
            stopScanSubject.OnNext(Unit.Default);
            return Task.CompletedTask;
        }
    }
}
