namespace BMD.His
{
    public interface IHisService
    {
        public Task<HisPatientEntity> GetPatientEntity(string externalId, CancellationToken cancel);
        public Task NotifyPatientEntity(HisPatientEntity hisPatientEntity, CancellationToken cancel);

    }
}
