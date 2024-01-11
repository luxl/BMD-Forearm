namespace BMD.Recon;

public class Utils
{
    public static string GenerateReconWorkDir(Guid reconId, bool isFake=false)
    {
        return isFake switch
        {
            true => Path.Join(Path.GetTempPath(), $"fake-bmd-recon-{reconId}"),
            _ => Path.Join(Path.GetTempPath(), $"bmd-recon-{reconId}"),
        };
    }
}