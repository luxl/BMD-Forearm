using BMD.Cache;
using BMD.CommonLib;
using BMD.Recon;
using DataModel;
using LinqToDB;
using Storage;
using System.Runtime.InteropServices;
namespace BMD.Image;

public class ImageQueryService
{
    private readonly BmdDb _db;
    private readonly LocalStorage.LocalStorage _storage;
    private readonly ImageCacheService _imageCache;

    public ImageQueryService(BmdDb db, IConfiguration config, ImageCacheService imageCache)
    {
        _db = db;
        _imageCache = imageCache;
        var storePath = config
            .GetSection("Storage")
            .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
        var storeDir = new DirectoryInfo(storePath);
        _storage = new LocalStorage.LocalStorage(
            new(
                dB: db,
                storageDirectory: storeDir
            ));
    }

    public async Task<ReconImage> GetBmdImageByImageId(Guid imageId, CancellationToken token = default)
    {
        // get from cache first
        var tryGetCache = _imageCache.BmdImageCache.Get(imageId);

        if (tryGetCache.IsSome())
        {
            return tryGetCache.Value;
        }

        try
        {
            var wrapper = await _storage.Storage.Image.Find.FindImageByIdAsync(imageId, token);
            var imgBytes = await wrapper.Blob.Stream.ToArrayAsync(token);
            var imgShorts = MemoryMarshal.Cast<byte, float>(imgBytes).ToArray();
            var bmdImage = new ReconImage
            {
                // todo: query from DB
                ImageMinMax = new ImageMinMax
                {
                    Min = 0,
                    Max = 2
                },
                ImageMeta = wrapper.Image,
                ImageData = imgShorts
            };
            return bmdImage;
        }
        catch (Exception e)
        {
            throw new Exception("Failed get bmd image", e);
        }

    }

    public async Task<BmdAndCompositionImage> GetDoubleEnergyImageByScanId(Guid scanId, CancellationToken token = default)
    {

        ValueTuple<Guid, Guid> images;
        try
        {
            var q = from scanResult in _db.Scan.ScanResults
                    join image in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals image.Id
                    where scanResult.Id == scanId
                    select new { image.HighEnergyImageId, image.LowEnergyImageId };
            var qq = await q.SingleAsync(token);
            images = new ValueTuple<Guid, Guid>(qq.HighEnergyImageId, qq.LowEnergyImageId);
        }
        catch (Exception e)
        {
            throw new Exception($"Failed get scan result for ({scanId}) while querying double-energy image", e);
        }

        var high = await GetBmdImageByImageId(images.Item1, token);
        var low = await GetBmdImageByImageId(images.Item2, token);
        return new BmdAndCompositionImage
        {
            ScanId = scanId,
            BmdImage = high,
            CompositionImage = low
        };
    }

    public async Task<ReconImage> GetHighEnergyImageByScanId(Guid scanId, CancellationToken token = default)
    {
        ValueTuple<Guid, Guid> images;
        try
        {
            var q = from scanResult in _db.Scan.ScanResults
                    join image in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals image.Id
                    where scanResult.Id == scanId
                    select new { image.HighEnergyImageId, image.LowEnergyImageId };
            var qq = await q.SingleAsync(token);
            images = new ValueTuple<Guid, Guid>(qq.HighEnergyImageId, qq.LowEnergyImageId);
        }
        catch (Exception e)
        {
            throw new Exception($"Failed get scan result for ({scanId}) while querying double-energy image", e);
        }

        return await GetBmdImageByImageId(images.Item1, token);
    }
}

public static class StreamExtensions
{
    public static async Task<byte[]> ToArrayAsync(this Stream stream, CancellationToken cancellation = default)
    {
        await using var memoryStream = new MemoryStream();
        await stream.CopyToAsync(memoryStream, cancellation);
        return memoryStream.ToArray();
    }
}