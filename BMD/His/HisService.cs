using BMD.Controllers.Patient;
using BMD.SignalRHub;
using DataModel;
using HIS;
using HIS.Abstract;
using HQLHttpLibrary;
using LinqToDB;
using System.Linq.Dynamic.Core.Tokenizer;
using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;

namespace BMD.His
{
    public class HisService(IServiceProvider service, EventNotificator notificator, IHis his, ILogger<HisService> logger) : IHisService
    {
        private readonly Subject<HisMsgEntity> getPatientOb = new();

        private IObservable<Unit> NotifyOb() =>
            his
                .ListenHisPatientSubject()
                .Select(p => p.Match<Patient, HisError, HisMsgEntity>(
                    OkMatch: HisMsg.HisSucessful,
                    ErrorMatch: HisMsg.HisError)
                )
                .Merge(getPatientOb)
                .SelectMany(p => Observable.FromAsync(notificator.Notify(p).WaitAsync));

        public async Task GetPatientEntity(string externalId, CancellationToken cancel)
        {
            logger.LogInformation($"GetPatientEntity {externalId}");

            await using var db = service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();

            getPatientOb.OnNext(HisMsg.HisFinding());

            var hispatient = await his.FindPatient(externalId, cancel);

            var hisMsg = hispatient.MatchResult(
                OkMatch: HisMsg.HisSucessful,
                ErrorMatch: HisMsg.HisError);

            var patient = await db.Patient.Patients.Where(p => p.ExternalId == externalId).SingleOrDefaultAsync(cancel);
            var patientNewestRiskFactors = patient != null ? await db.Patient.RiskFactors.PatientNewestRiskFactorsById(patient.Id).SingleOrDefaultAsync(cancel) : null;


            var hisMsgResult = hisMsg.MatchOk(
                hisVal => hisVal with
                {
                    Id = patient?.Id,
                    Name =  hisVal.Name,
                    CurrentHeight = hisVal.CurrentHeight != null ? hisVal.CurrentHeight : patient?.CurrentHeight,
                    CurrentWeight = hisVal.CurrentWeight != null ? hisVal.CurrentWeight : patient?.CurrentWeight,
                    Birthday = hisVal.Birthday,
                    CurrentSex = hisVal.CurrentSex,
                    Race = hisVal.Race != null ? hisVal.Race : patient?.Race == null ? null : Enum.Parse<DataModel.Types.Patient.Race>(patient.Race),
                    ContactPhoneNumber = hisVal.ContactPhoneNumber != null ? hisVal.ContactPhoneNumber : patient?.ContactPhoneNumber,
                    Address = hisVal.Address != null ? hisVal.Address : patient?.Address,
                    RiskFactor = hisVal.RiskFactor != null ? hisVal.RiskFactor : patientNewestRiskFactors?.ToHttpRiskFactor()
                })
                .Match<HisPatientEntity,HisErrorEntity,HisMsgEntity>(
                    ok => ok,
                    err => err
                );

            getPatientOb.OnNext(hisMsgResult);
        }

        public async Task InitializeAsync()
        {
            logger.LogInformation($"InitializeAsync HisService");

            try
            {
                //using var db = service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
                //var defHisConnection = await db.System.HisSettings.Select(s => s.ConnectionString).SingleOrDefaultAsync();

                //his.Connect(defHisConnection);
                NotifyOb().Subscribe();
            }
            catch (Exception e)
            {
                logger.LogInformation($"Initializec HisService Failed : {e.Message}");
            }
            return Task.CompletedTask;
        }
    }
}
