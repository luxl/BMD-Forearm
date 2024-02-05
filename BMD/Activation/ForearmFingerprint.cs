using System.Security.Cryptography;
using System.Text;
using DataModel;
using LinqToDB;

namespace BMD.Activation;

public class ForearmFingerprint(IServiceProvider serviceProvider): IFingerprint
{
    public IFingerprintResult FingerprintResult { get; private set; } = new FingerprintFailed
    {
        Err = "not-calculated"
    };

    public async Task<IFingerprintResult> CalculateFingerprint()
    {
        try
        {
            await using var db = serviceProvider.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
            var sysInfo = await db.System.Infos.SingleAsync();
            IFingerprint baseFingerprint = this;
            var pcInfo = baseFingerprint.PcInfo(sysInfo.ProductUniqueNumber.ToString());
            var hash = GetHash(pcInfo);
            FingerprintResult = new FingerprintOk
            {
                Value = hash
            };
            return FingerprintResult;
        }
        catch (Exception e)
        {
            FingerprintResult = new FingerprintFailed
            {
                Err = "product-id-err"
            };
            return FingerprintResult;
        }
    }
    
    private string GetHash(string pcInfo)
    {
        ASCIIEncoding enc = new();
        var bt = enc.GetBytes(pcInfo);
        var hash = SHA3_256.HashData(bt);
        return GetHexString(hash);
    }
    
    private string GetHexString(byte[] bt)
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