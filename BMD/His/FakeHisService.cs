using BMD.Controllers.Analyze;
using BMD.SignalRHub;
using DataModel.Types.Patient;

namespace BMD.His
{
    public class FakeHisService(EventNotificator notificator) : IHisService
    {
        public readonly string[] lastnameComp = 
            [
                "李",
                "刘",
                "王",
                "司马",
                "牛",
                "赵",
                "孙",
                "Alex",
                "Jhon",
                "Sara",
                "Felix",
                "Lucas",
                "Victor"
            ];
        public readonly string[] firstnameComp =
            [
                "华",
                "梁",
                "花",
                "亮",
                "佳",
                "辰",
                "泽",
                "浩",
                " Aaron",
                " Grande",
                " Sara",
                " Joel",
                " Roan",
                " Luis"
            ];
        public async Task<HisPatientEntity> GetPatientEntity(string externalId, CancellationToken cancel)
        {
            return new()
            {
                ExternalId = externalId,
                Birthday = DateTime.Now,
                CurrentHeight = 165
            };
        }

        public Sex? RandomSex()
        {
            var rnd = new Random();
            var n = rnd.Next(0, 3);

            Sex? sex =
                n switch
                {
                    1 => Sex.Male,
                    2 => Sex.Female,
                    3 => Sex.Other,
                    _ => null
                };
            return sex;
        }
        public Race? RandomRace()
        {
            var rnd = new Random();
            var n = rnd.Next(0, 3);

            Race? sex =
                n switch
                {
                    1 => Race.Yellow,
                    2 => Race.White,
                    3 => Race.Black,
                    _ => null
                };
            return sex;
        }
        public async Task NotifyPatientEntity(HisPatientEntity hisPatientEntity, CancellationToken cancel)
        {
            var deffake = await GetPatientEntity("", cancel);
            var rnd = new Random();
            var n = rnd.Next(2, 3);
            var lname = lastnameComp[rnd.Next(0, lastnameComp.Length - 1)] + firstnameComp[rnd.Next(0,firstnameComp.Length - 1)];
            var name = n == 2 ? lname : firstnameComp[firstnameComp.Length - 1] + lname;

            var fake = deffake with
            {
                ExternalId = Guid.NewGuid().ToString(),
                Name = name,
                Birthday = rnd.Next(0, 1) == 0 ? null : DateTimeOffset.Now,
                CurrentHeight = rnd.Next(0,1) == 0 ? null : rnd.Next(10, 250),
                CurrentWeight = rnd.Next(0, 1) == 0 ? null : rnd.Next(10, 300),
                CurrentSex = RandomSex()?.ToString(),
                Race = RandomRace()?.ToString(),
            };
            await notificator.Notify(fake);
        }

        public Task InitializeAsync()
        {
            return Task.CompletedTask;
        }
    }
}
