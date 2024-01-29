namespace BMD.QualityAssurance;

public static class ConstVars
{
    public const double QaPosX = 246 - 25;
    public const double QaPosY = 696 + 60;
    public const double QaScanLength = 100;
    public const double QaScanWidth = 160;
    
    public const double TableDataPosX = 150;
    public const double TableDataPosY = 500;
    public const double TableDataScanWidth = 300;
    public const double TableDataScanLength = 50;
    public const double TableDataScanSpeed = 25;
    
    
}

public static class Utils
{
    public static string LatestQaTableDataPath()
    {
        return Path.Join(Path.GetTempPath(), "table-data.s");
    }
}