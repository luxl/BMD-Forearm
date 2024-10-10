using System.Management;

namespace BMD.Activation;

public enum FingerprintKind
{
    Success,
    Error
}

public interface IFingerprintResult
{
    public FingerprintKind Kind { get; init; }

    public bool IsOk()
    {
        return Kind switch
        {
            FingerprintKind.Success => true,
            _ => false
        };
    }
}

public record FingerprintOk : IFingerprintResult
{
    public FingerprintKind Kind { get; init; } = FingerprintKind.Success;

    public required string Value { get; init; }
}

public record FingerprintFailed: IFingerprintResult
{
    public FingerprintKind Kind { get; init; } = FingerprintKind.Error;
    public required string Err { get; init; }
}

public interface IFingerprint
{
    public IFingerprintResult FingerprintResult { get; }
    public Task<IFingerprintResult> CalculateFingerprint();

    private static string? pcInfoCache;
    private static void InitPcInfo(string productId, ILogger logger)
    {
        var cpuId = CpuId();
        var biosId = BiosId();
        var baseId = BaseId();
        // var videoId = VideoId();
        
        var hardwareInfo = $"================= Hardware Info ===================\n" +
                           $"CpuId: {cpuId}\n" +
                           $"BiosId: {biosId}\n" +
                           $"BaseId: {baseId}\n" +
                           // $"VideoId: {videoId}\n" +
                           $"ProductId: {productId}\n" +
                           $"==================================================\n";
        logger.LogInformation(hardwareInfo);
        pcInfoCache = "CPU >> " + cpuId +
               "\nBIOS >> " + biosId +
               "\nBASE >> " + baseId +
               //+"\nDISK >> "+ diskId() +
               // "\nVIDEO >> " + videoId +
               //"\nMAC >> " + macId() +
               //generate a unique id
               "\nPRODUCT >> " + productId;
    }

    public static string PcInfo(string productId, ILogger logger)
    {
        if(pcInfoCache == null)
        {
            InitPcInfo(productId, logger);
        }
        return pcInfoCache ?? throw new Exception("pcInfoCache not inited");
    }

/*    private static string Identifier(string wmiClass, string wmiProperty, string wmiMustBeTrue)
    {
        string result = "";
        var mc = new System.Management.ManagementClass(wmiClass);
        var moc = mc.GetInstances();
        foreach (var mo in moc)
        {
            if (mo[wmiMustBeTrue].ToString() == "True")
            {
                //Only get the first one
                if (result == "")
                {
                    try
                    {
                        result = mo[wmiProperty] == null ? "" : mo[wmiProperty].ToString();
                        break;
                    }
                    catch
                    {
                    }
                }
            }
        }
        return result;
    }*/

    private static string Identifier(string wmiClass, string wmiProperty)
    {
        if (OperatingSystem.IsWindows() is false)
        {
            return Guid.Empty.ToString();
        }
        string result = "";
        var mc = new System.Management.ManagementClass(wmiClass);
        var moc = mc.GetInstances();
        foreach (var mo in moc)
        {
            //Only get the first one
            if (result == "")
            {
                try
                {
                    result = mo[wmiProperty] == null ? "" : mo[wmiProperty].ToString();
                    break;
                }
                catch
                {
                }
            }
        }
        return result;
    }

    private static string CpuId()
    {
        //Uses first CPU identifier available in order of preference
        //Don't get all identifiers, as it is very time consuming
        string retVal = Identifier("Win32_Processor", "UniqueId");
        if (retVal == "") //If no UniqueID, use ProcessorID
        {
            retVal = Identifier("Win32_Processor", "ProcessorId");
            if (retVal == "") //If no ProcessorId, use Name
            {
                retVal = Identifier("Win32_Processor", "Name");
                if (retVal == "") //If no Name, use Manufacturer
                {
                    retVal = Identifier("Win32_Processor", "Manufacturer");
                }
                //Add clock speed for extra security
                // retVal += Identifier("Win32_Processor", "MaxClockSpeed");
            }
        }
        return retVal;
    }
    
    private static string BiosId()
    {
        return Identifier("Win32_BIOS", "Manufacturer")
               // + Identifier("Win32_BIOS", "SMBIOSBIOSVersion")
               + Identifier("Win32_BIOS", "IdentificationCode")
               + Identifier("Win32_BIOS", "SerialNumber");
        // + Identifier("Win32_BIOS", "ReleaseDate")
        // + Identifier("Win32_BIOS", "Version");
    }

/*    private static string DiskId()
    {
        return Identifier("Win32_DiskDrive", "Model")
               + Identifier("Win32_DiskDrive", "Manufacturer")
               + Identifier("Win32_DiskDrive", "Signature")
               + Identifier("Win32_DiskDrive", "TotalHeads");
    }*/

    private static string BaseId()
    {
        return Identifier("Win32_BaseBoard", "Model")
               + Identifier("Win32_BaseBoard", "Manufacturer")
               + Identifier("Win32_BaseBoard", "Name");
        // + Identifier("Win32_BaseBoard", "SerialNumber");
    }

    private static string VideoId()
    {
        return Identifier("Win32_VideoController", "Name");
        // return Identifier("Win32_VideoController", "DriverVersion")
        //        + Identifier("Win32_VideoController", "Name");
    }

/*    private static string EthMacAddr()
    {
        return Identifier("Win32_NetworkAdapterConfiguration",
            "MACAddress", "IPEnabled");
    }*/
}