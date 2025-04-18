using System.Security.Cryptography;
using System.Text;
using DataModel;
using LinqToDB;

namespace BMD.Activation;

public class ForearmFingerprint(ILogger<ForearmFingerprint> logger,IServiceProvider serviceProvider): IFingerprint
{
    public IFingerprintResult FingerprintResult { get; private set; } = new FingerprintFailed
    {
        Err = "not-calculated"
    };

    public async Task<IFingerprintResult> CalculateFingerprint()
    {
        try
        {
            using var scope = serviceProvider.CreateScope();
            await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
            var sysInfo = await db.System.Infos.SingleAsync();
            var pcInfo = IFingerprint.PcInfo(sysInfo.ProductUniqueNumber.ToString(), logger);
            var hash = GetHash(pcInfo);
            FingerprintResult = new FingerprintOk
            {
                Value = hash
            };
            logger.LogInformation($"Fingerprint: {hash}");
            return FingerprintResult;
        }
        catch(Exception ex)
        {
            logger.LogError(ex.Message);
            FingerprintResult = new FingerprintFailed
            {
                Err = "product-id-err"
            };
            return FingerprintResult;
        }
    }
    
    private static string GetHash(string pcInfo)
    {
        ASCIIEncoding enc = new();
        var bt = enc.GetBytes(pcInfo);
        var hash = SHA256.HashData(bt);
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