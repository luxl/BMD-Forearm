using BMD.Controllers.Analyze;
using BMD.SignalRHub;
using DataModel;
using DataModel.Types.Patient;
using HIS;
using LinqToDB;
using System.Reactive;
using System.Reactive.Linq;

namespace BMD.His
{
    public class HisService(IServiceProvider service, EventNotificator notificator, IHis his) : IHisService
    {
        private readonly IObservable<Unit> notifyOb =
            his
                .ListenHisPatientSubject()
                .Select(ParsePatient)
                .SelectMany(p => Observable.FromAsync(notificator.Notify(p).WaitAsync));

        private static HisPatientEntity ParsePatient(HIS.Abstract.Patient patient)
        => new()
        {
            ExternalId = patient.HisId,
            Name = patient.Name,
            Birthday = patient.Birthday,
            CurrentHeight = patient.CurrentHeight,
            CurrentWeight = patient.CurrentWeight,
            CurrentSex = patient.CurrentSex,
            Race = patient.Race,
            Address = patient.Address,
            ContactPhoneNumber = patient.ContactPhoneNumber,
        };

        public async Task<HisPatientEntity?> GetPatientEntity(string externalId, CancellationToken cancel)
        {
            var patient = await his.FindPatient(externalId, cancel);
            return patient == null ? null : ParsePatient(patient);
        }

        public async Task InitializeAsync()
        {
            using var db = service.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
            var defHisConnection = await db.System.HisSettings.Select(s => s.ConnectionString).SingleAsync();

            his.Reset(defHisConnection);
            notifyOb.Subscribe();
        }
    }
}
