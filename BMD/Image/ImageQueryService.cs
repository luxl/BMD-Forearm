using System.Runtime.InteropServices;
using BMD.Cache;
using BMD.Recon;
using DataModel;
using DataModel.ScanWithIndex;
using LinqToDB;
using Microsoft.FSharp.Core;
using Storage;
using BMD.CommonLib;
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

    public async Task<BmdImage> GetBmdImageByImageId(Guid imageId, CancellationToken? token)
    {
        // todo: try get image from memory cache first
        // 会遍历两边， 用GET会好点应该
/*        if (_imageCache.DoubleEnergyImageCache().ContainsKey(imageId))
        {
            return _imageCache.DoubleEnergyImageCache().TryGet(imageId);
        }
*/
        var tryGetCache = _imageCache.DoubleEnergyImageCache().Get(imageId);

        if (tryGetCache.IsSome())
        {
            return tryGetCache.Value;
        }

        try
        {
            var wrapper = await _storage.Storage.Image.Find.FindImageByIdAsync(imageId, token);
            var imgBytes = await wrapper.Blob.Stream.ToArrayAsync();
            var imgShorts = MemoryMarshal.Cast<byte, short>(imgBytes).ToArray();
            var bmdImage = new BmdImage
            {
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

    public async Task<DoubleEnergyImage> GetDoubleEnergyImageByScanId(Guid scanId, CancellationToken? token)
    {

        var t = token ?? new CancellationToken();
        ValueTuple<Guid, Guid> images;
        try
        {
            var q = from scanResult in _db.Scan.ScanResults
                join image in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals image.Id
                where scanResult.Id == scanId
                select new {image.HighEnergyImageId, image.LowEnergyImageId};
            var qq = await q.SingleAsync(t);
            images = new ValueTuple<Guid, Guid>(qq.HighEnergyImageId, qq.LowEnergyImageId);
        }
        catch (Exception e)
        {
            throw new Exception($"Failed get scan result for ({scanId}) while querying double-energy image", e);
        }

        var high = await GetBmdImageByImageId(images.Item1, token);
        var low = await GetBmdImageByImageId(images.Item2, token);
        return new DoubleEnergyImage
        {
            ScanId = scanId,
            HighEnergyImage = high,
            LowEnergyImage = low
        };
    }

    public async Task<BmdImage> GetHighEnergyImageByScanId(Guid scanId, CancellationToken? token)
    {
        var t = token ?? new CancellationToken();
        ValueTuple<Guid, Guid> images;
        try
        {
            var q = from scanResult in _db.Scan.ScanResults
                join image in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals image.Id
                where scanResult.Id == scanId
                select new {image.HighEnergyImageId, image.LowEnergyImageId};
            var qq = await q.SingleAsync(t);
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
    public static async Task<byte[]> ToArrayAsync(this Stream stream)
    {
        var memoryStream = new MemoryStream();
        await stream.CopyToAsync(memoryStream);
        return memoryStream.ToArray();
    }
}