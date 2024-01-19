using DataModel.Types.Scan;

namespace BMD.Scan;

public class Utils
{
    public static bool IsHeadToFootScan(ScanType scanType)
    {
        return scanType switch
        {   
            ScanType.FullBody or ScanType.SmallAnimal or ScanType.LeftForearm or ScanType.RightHand or ScanType.QAPhantom => true,
            _ => false,
        };
    }
}