using BMD.Scan;
using BMDControlClient;
using DataModel;
using LinqToDB;
using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;

namespace BMD.Forearm.Scan
{
    public class ScanService : IScanFlow
    {
        private readonly Subject<(Guid ScanId, Guid ReconId, DetectorInit scanInitParam)>  startScanSubject;
        private readonly Subject<Unit> stopScanSubject;
        private readonly ILogger<ScanService> logger;
        private readonly IServiceProvider serviceProvider;
        private readonly DeviceClient deviceClient;

        public ScanService(ILogger<ScanService> logger, IServiceProvider serviceProvider, DeviceClient deviceClient, IConfiguration config)
        {
            this.logger = logger;
            this.serviceProvider = serviceProvider;
            this.deviceClient = deviceClient;
        }

        public Task AutoPrepareXYPosition(Guid scanId, string scanType)
            => Task.CompletedTask;

        public IObservable<(List<RawImageData>, ((Guid, RowScanFinished), StartScanReq))> OneRowRawImageDataStream()
        {
            return startScanSubject
                .SelectMany(p => Observable.FromAsync(c =>
                {

                    var result = new RawImageData { Data = new Google.Protobuf.ByteString() };

                }));

        }

        public Task PauseCurrentScan(Guid scanId)
            => Task.CompletedTask;

        public Task ResetTable(Guid scanId)
            => Task.CompletedTask;

        public Task ResumeCurrentScan(Guid scanId)
            => Task.CompletedTask;

        public IObservable<RowScanFinished> RowScanFinishedEvents()
            => Observable.Empty<RowScanFinished>();

        public IObservable<ScanResult> ScanResultEvents()
            => Observable.Empty<ScanResult>();

        public IObservable<BmdScanState> ScanStateStream()
        {
            throw new NotImplementedException();
        }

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

        private static async Task InstertScanProcess(BmdDb db, Guid scanId, CancellationToken token)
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
                    await InstertScanProcess(db, scanId, token);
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

        public async Task StartScan(Guid scanId, Guid reconId, DetectorInit scanInitParam, CancellationToken token)
        {
            logger.LogInformation("Get start scan request, scan-id: {}, recon-id: {}", scanId, reconId);
            using var scope = serviceProvider.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
            await SaveScanProcess(db, scanId, token);
            logger.LogInformation("upsert scan process into db succeed");

            startScanSubject.OnNext((scanId, reconId, scanInitParam));
        }

        public Task StopCurrentScan(Guid scanId)
        {
            throw new NotImplementedException();
        }

        public IObservable<TableMovingState> TableMovingStateStream()
            => Observable.Empty<TableMovingState>();
    }
}
