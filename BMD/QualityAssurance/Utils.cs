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

public enum TableDataScanCurrentAndSpeed
{
    Current1_25Speed50,
    Current1_25Speed150,
    Current0_625Speed50,
    Current0_625Speed150,
}

public static class Utils
{
    public static string LatestQaTableDataPath(TableDataScanCurrentAndSpeed currentSpeed)
    {
        var name = currentSpeed switch
        {
            TableDataScanCurrentAndSpeed.Current1_25Speed50 => "data_bin_current_1_25_speed_50",
            TableDataScanCurrentAndSpeed.Current1_25Speed150 => "data_bin_current_1_25_speed_150",
            TableDataScanCurrentAndSpeed.Current0_625Speed50 => "data_bin_current_0_625_speed_50",
            TableDataScanCurrentAndSpeed.Current0_625Speed150 => "data_bin_current_0_625_speed_150",
            _ => throw new ArgumentOutOfRangeException(nameof(currentSpeed), currentSpeed, null)
        };
        return Path.Join(Path.GetTempPath(), "table-data.s");
    }
    
    public static TableDataScanCurrentAndSpeed GetTableDataScanCurrentAndSpeedByScanParam(double current, double speed)
    {
        return current switch
        {
            1.25 when Math.Abs(speed - 50) < 1e-5 => TableDataScanCurrentAndSpeed.Current1_25Speed50,
            1.25 when Math.Abs(speed - 150) < 1e-5 => TableDataScanCurrentAndSpeed.Current1_25Speed150,
            0.625 when Math.Abs(speed - 50) < 1e-5 => TableDataScanCurrentAndSpeed.Current0_625Speed50,
            0.625 when Math.Abs(speed - 150) < 1e-5 => TableDataScanCurrentAndSpeed.Current0_625Speed150,
            _ => throw new ArgumentException("Cannot find the corresponding TableDataScanCurrentAndSpeed, please check the current and speed.")
        };
    }
}