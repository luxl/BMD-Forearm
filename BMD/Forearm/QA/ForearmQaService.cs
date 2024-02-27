using BMD.Controllers.Scan;
using BMD.Forearm.Scan;
using BMD.SignalRHub;
using DataModel;
using DataModel.Types.Scan;
using LinqToDB;
using Storage;
using System.Reactive.Linq;

namespace BMD.Forearm.QA
{
    public class ForearmQaService(IServiceProvider services, ScanService scanService, EventNotificator notificator)
    {
        public async Task<QaHistory?> GetLastQa(CancellationToken cancel)
        {
            await using var db = services.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();

            var qa = await db.QualityAssurance.QualityAssurances.OrderByDescending(q => q.StartDate).FirstAsync(cancel);
            if (qa == null)
            {
                return null;
            }
            var qaResult = await db.QualityAssurance.Results.FindSingleAsync(q => q.Id == qa.Id,cancel);
            var imgId =
                from qs in db.QualityAssurance.QaScans
                where qs.Id == qa.Id
                join s in db.Scan.ScanResults on qs.ScanId equals s.Id
                join res in db.Scan.ResultEnergyImages on s.ResultEnergyImageId equals res.Id
                select res.HighEnergyImageId;

            return new QaHistory
            {
                Qa = qa,
                Result = qaResult,
                ImageId = await imgId.SingleAsync(cancel)
            };
        }

        public async Task<Guid> StartQACapture(Guid qaId, CancellationToken cancel)
        {
            await using var db = services.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();

            var qa = new QualityAssuranceSchema.QualityAssurance
            {
                Id = qaId,
                State = "Start",
                StartDate = DateTimeOffset.Now,
            };

            await qa.InsertToDbAsync(db, cancel);

            var scan = new ScanSchema.Scan { 
                Id = Guid.NewGuid(),
                Name = "QA",
                ScanType = ScanType.WaterModel.ToString(),
                ScanLengthMm = 40,
                ScanWidthMm = 60,
            };

            await scan.InsertToDbAsync(db, cancel: cancel);

            var qaScan = new QualityAssuranceSchema.QaScan
            {
                Id = qaId,
                ScanId = scan.Id
            };

            await db.InsertAsync(qaScan,token: cancel);

            //start scan
            await scanService.StartScan(scan.Id, Guid.NewGuid(), DetectorInit.DefaultParam(), cancel);

            return scan.Id;
        }

        public async Task StartQACalc(Guid qaId, CancellationToken cancel)
        {
            await using var db = services.CreateAsyncScope().ServiceProvider.GetRequiredService<BmdDb>();
            var qa = await db.QualityAssurance.QualityAssurances.FindSingleAsync(q => q.Id == qaId, cancel);
            qa.State = "Calc";
            await qa.UpdateDbAsync(db, cancel);

            var scanId = await
                db
                    .QualityAssurance
                    .QaScans
                    .Where(s => s.Id == qaId)
                    .Select(s => s.ScanId)
                    .SingleAsync(cancel);

            var imgs = await
                (from res in db.Scan.ScanResults
                 where res.Id == scanId
                 join resImg in db.Scan.ResultEnergyImages on res.ResultEnergyImageId equals resImg.Id
                 select resImg).SingleAsync(cancel);

            var storage = services.CreateScope().ServiceProvider.GetRequiredService<LocalStorage.LocalStorage>();

            var img =
                await storage.Storage.Image.Find.FindImageByIdAsync(imgs.HighEnergyImageId, cancel);

            var result = await CalcQA(img, cancel);

            await using var trans = await db.BeginTransactionAsync(cancel);

            try
            {
                var qaResultEntity = new QualityAssuranceSchema.Result
                {
                    Id = qaId,
                    EndDate = DateTimeOffset.Now,
                    Result_ = result
                };
                await db.InsertAsync(qaResultEntity, token: cancel);

                await notificator.Notify(new QaOkMessage
                {
                    Result = result
                });

                qa.State = "Done";
                await qa.UpdateDbAsync(db, cancel);

                await trans.CommitAsync(cancel);
            }
            catch (Exception e)
            {

                await notificator.Notify(new QaErrorMessage
                {
                    Message = e.Message
                });

                await trans.RollbackAsync(cancel);
                throw;
            }
        }

        private async Task<string> CalcQA(IStorage.Image.Wrapper img, CancellationToken cancel)
        {
            // DoSomeThing here
            var rnd = new Random();
            return $"{{ \"DensityGPerCm\" : {rnd.NextDouble()}, \"DeviationPerCent\" : {rnd.Next(3) * 33} }}";
        }

    }
}
