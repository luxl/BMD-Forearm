using System.Reflection;
using System.Runtime.InteropServices;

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

    public static string GenerateReconRawDataPath(Guid reconId, bool isFake = false)
    {
        return isFake switch
        {
            true => Path.Join(Path.GetTempPath(),"bmd-raw", $"fake-{reconId}.parquet"),
            _ => Path.Join(Path.GetTempPath(), "bmd-raw", $"{reconId}.parquet"),
        };
    }

    public static string ReconProgramPath()
    {
        return Path.Join(Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location), "recon",
            RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "bmdRecon.exe" : "bmdRecon");
    }
}