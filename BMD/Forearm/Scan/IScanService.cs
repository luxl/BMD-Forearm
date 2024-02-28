namespace BMD.Forearm.Scan
{
    public interface IScanService<P>
    {
        Task StartScan(Guid scanId, Guid reconId, P scanInitParam, CancellationToken token);
        Task StopCurrentScan(Guid scanId);
    }

    public interface IForearmScanService : IScanService<DetectorInit> { }

}
