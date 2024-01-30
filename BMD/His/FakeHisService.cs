using BMD.SignalRHub;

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
                "Alex",
                "Jhon",
                "Sara"
            ];
        public readonly string[] firstnameComp =
            [
                "华",
                "梁",
                "花",
                "亮",
                "佳",
                " Aaron",
                " Grande",
                " Sara"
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

        public async Task NotifyPatientEntity(HisPatientEntity hisPatientEntity, CancellationToken cancel)
        {
            var deffake = await GetPatientEntity("", cancel);
            var rnd = new Random();
            var n = rnd.Next(2, 3);
            var lname = lastnameComp[rnd.Next(0, 7)] + firstnameComp[rnd.Next(0,7)];
            var name = n == 2 ? lname : firstnameComp[rnd.Next(0, 7)] + lname;

            var fake = deffake with
            {
                ExternalId = Guid.NewGuid().ToString(),
                Name = name,
                Birthday = DateTimeOffset.Now,
                CurrentHeight = rnd.Next(10, 250),
                CurrentWeight = rnd.Next(10, 300)
            };
            await notificator.Notify(fake);
        }
    }
}
