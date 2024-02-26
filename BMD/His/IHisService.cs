namespace BMD.His
{
    public interface IHisService
    {
        //public Task InitializeAsync(CancellationToken cancel);
        public Task GetPatientEntity(string externalId, CancellationToken cancel);
        Task InitializeAsync();
        //public Task NotifyPatientEntity(HisPatientEntity hisPatientEntity, CancellationToken cancel);
    }
}
