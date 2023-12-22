namespace BMD.Recon;

public class Utils
{
    public static string GenerateReconWorkDir(Guid reconId)
    {
        return Path.Join(Path.GetTempPath(), $"bmd-recon-{reconId}");
    }
}