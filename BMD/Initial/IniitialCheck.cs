using DataModel;
using LinqToDB;

namespace BMD.Initial
{
    public class IniitialCheck : IDisposable
    {
        private readonly IServiceScope _scope;
        public IniitialCheck(IServiceProvider services, CancellationToken cancel = default)
        {
            _scope = services.CreateScope();
            var db = _scope.ServiceProvider.GetService<BmdDb>() ?? throw new Exception("BmdDb is null");
            CheckSex(db, cancel).Wait();



        }

        private async Task CheckSex(BmdDb db, CancellationToken cancel = default)
        {
            var sexTypes = Enum.GetValues<DataModel.Types.Patient.Sex>();
            var sexTableValues = await db.Patient.Sexes.Select(s => s.Sex1).ToArrayAsync(cancel);
            var lostSex = sexTypes.Where(s => !sexTableValues.Contains(s.ToString()));
            foreach (var sex in lostSex)
            {
                var s = new PatientSchema.Sex { Sex1 = sex.ToString() };
                await db.InsertAsync(s);
            }

        }
        public void Dispose()
        {
            _scope?.Dispose();
        }
    }
}
