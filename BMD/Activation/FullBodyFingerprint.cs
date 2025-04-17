using System.Security.Cryptography;
using System.Text;
using BMD.DeviceControl;
using BMDControlClient;
using DataModel;
using LinqToDB;

namespace BMD.Activation;

public class FullBodyFingerprint(FullBodyDeviceControl deviceControl, IServiceProvider serviceProvider, ILogger<FullBodyFingerprint> logger): IFingerprint
{
    public IFingerprintResult FingerprintResult { get; private set; } = new FingerprintFailed
    {
        Err = "not-calculated"
    };

    public async Task<IFingerprintResult> CalculateFingerprint()
    {
        DevId linuxId;
        DevId fpgaId;
        try
        {
            linuxId = await deviceControl.GetLinuxId(new CancellationTokenSource(50).Token);
            fpgaId = await deviceControl.GetFpgaId(new CancellationTokenSource(50).Token);
        }
        catch
        {
            FingerprintResult = new FingerprintFailed
            {
                Err = "device-not-connect"
            };
            return FingerprintResult;
        }

/*        try
        {*/
        using var scope = serviceProvider.CreateScope();
            await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
            var sysInfo = await db.System.Infos.SingleAsync();
            var pcInfo = IFingerprint.PcInfo(sysInfo.ProductUniqueNumber.ToString(), logger);
            var hash = GetHash(pcInfo, linuxId.Id.ToByteArray(), fpgaId.Id.ToByteArray());
            FingerprintResult = new FingerprintOk
            {
                Value = hash
            };
            return FingerprintResult;
/*        }
        catch (Exception e)
        {
            FingerprintResult = new FingerprintFailed
            {
                Err = "product-id-err"
            };
            return FingerprintResult;
        }*/
    }

    private static string GetHash(string pcInfo, byte[] linuxId, byte[] fpgaId)
    {
        ASCIIEncoding enc = new();
        byte[] bt = enc.GetBytes(pcInfo);
        var newCode = bt.Concat(linuxId).Concat(fpgaId).ToArray();
        var hash = SHA256.HashData(newCode);
        return GetHexString(hash);
    }

    private static string GetHexString(byte[] bt)
    {
        string s = string.Empty;
        for (int i = 0; i < bt.Length; i++)
        {
            byte b = bt[i];
            int n, n1, n2;
            n = b;
            n1 = n & 15;
            n2 = n >> 4 & 15;
            if (n2 > 9)
                s += ((char)(n2 - 10 + 'A')).ToString();
            else
                s += n2.ToString();
            if (n1 > 9)
                s += ((char)(n1 - 10 + 'A')).ToString();
            else
                s += n1.ToString();
            if (i + 1 != bt.Length && (i + 1) % 2 == 0) s += "-";
        }
        return s;
    }
}