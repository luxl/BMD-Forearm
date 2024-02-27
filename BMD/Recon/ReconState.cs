using BMD.SignalRHub;

namespace BMD.Recon
{
    public enum ReconStateEnum
    {
        ERROR
    }


    [SignalRSubject("recon.state")]
    public record ReconState(ReconStateEnum Kind);

    public record ReconFailed() : ReconState(ReconStateEnum.ERROR)
    {
    }
}
