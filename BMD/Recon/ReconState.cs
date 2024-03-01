using BMD.SignalRHub;

namespace BMD.Recon
{
    public enum ReconStateEnum
    {
        ERROR,
        OK,
    }


    [SignalRSubject("recon.state")]
    public record ReconState(ReconStateEnum Kind);

    public record ReconFailed() : ReconState(ReconStateEnum.ERROR)
    {
    }
    public record ReconDone() : ReconState(ReconStateEnum.OK)
    {
    }
}
