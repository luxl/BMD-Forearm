using BMD.Cache;
using BMD.CommonLib;
using BMD.Recon;
using DataModel;
using LinqToDB;
using Storage;
using System.Runtime.InteropServices;
using DataModel.Types.Scan;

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

    private async Task<ReconImage> GetFixImg(Guid imageId, Guid reconId, bool isBmd, ScanType scanType)
    {
        var fileName = isBmd ? $"bmd-img-{imageId}.1" : $"tsu-img-{imageId}.2";
        using var f = File.OpenRead(Path.Join(Path.GetTempPath(), $"bmd-recon-{reconId}", fileName));
        var tmp_img = await GetBmdImageByImageId(imageId);
        var data = await f.ToArrayAsync();
        var dd = MemoryMarshal.Cast<byte, float>(data.AsSpan()).ToArray();
        var newBmd = tmp_img with { ImageData = dd };
        
        return scanType switch
        {
            ScanType.LeftForearm => VerticalFlipImage(newBmd),
            ScanType.RightForearm => HorizonFlipImage(newBmd),
            ScanType.RightHand=> newBmd,
            _ => VerticalFlipImage(HorizonFlipImage(newBmd))
        };
    }
    
    private static ReconImage VerticalFlipImage(ReconImage originImage)
    {
        var originData = originImage.ImageData;
        var rowNum = originImage.ImageMeta.Shape.Z;
        var colNum = originImage.ImageMeta.Shape.X;
        
        var flipped = new float[rowNum, colNum];
        Buffer.BlockCopy(originData, 0, flipped, 0, originData.Length * sizeof(float));

        for (int i = 0; i < rowNum/2; i++)
        {
            for (int j = 0; j < colNum; j++)
            {
                (flipped[i, j], flipped[rowNum - 1 - i, j]) = (flipped[rowNum - 1 - i, j], flipped[i, j]);
            }
        }
        Buffer.BlockCopy(flipped, 0, originImage.ImageData, 0, originData.Length * sizeof(float));
        return originImage;
    }

    private static ReconImage HorizonFlipImage(ReconImage originImage)
    {
        var originData = originImage.ImageData;
        var rowNum = originImage.ImageMeta.Shape.Z;
        var colNum = originImage.ImageMeta.Shape.X;
        
        var flipped = new float[rowNum, colNum];
        Buffer.BlockCopy(originData, 0, flipped, 0, originData.Length * sizeof(float));

        for (int i = 0; i <  colNum/2; i++)
        {
            for (int j = 0; j < rowNum; j++)
            {
                (flipped[j, i], flipped[j, colNum - 1 - i]) = (flipped[j, colNum - 1 - i], flipped[j, i]);
            }
        }
        Buffer.BlockCopy(flipped, 0, originImage.ImageData, 0, originData.Length * sizeof(float));
        return originImage;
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
            var isFloat = wrapper.Image.Image.DataType switch
            {
                "<f4" => true,
                _ => false
            };
            float[] imgBinData;
            if (!isFloat)
            {
                var data = MemoryMarshal.Cast<byte,  short>(imgBytes).ToArray();
                imgBinData = new float[data.Length];
                for (int i = 0; i < data.Length; i++)
                {
                    imgBinData[i] = data[i];
                }
            }
            else
            {
                imgBinData = MemoryMarshal.Cast<byte,  float>(imgBytes).ToArray();
            }

            var minMax = await GetImageMinMax(imageId, imgBinData);
            wrapper.Image.Image.DataType = "<f4";
            var bmdImage = new ReconImage
            {
                ImageMinMax = minMax,
                ImageMeta = wrapper.Image,
                ImageData = imgBinData
            };
            return bmdImage;
        }
        catch (Exception e)
        {
            throw new Exception("Failed get bmd image", e);
        }

    }

    public async Task<ImageMinMax> GetImageMinMax(Guid imageId, float[] imageData)
    {
        // try get from db first, if not found, then calc from image
        try
        {
            var minMax = await _db.Image.ImageMinMaxes.Where(v => v.Id == imageId).SingleAsync();
            return new ImageMinMax
            {
                Min = minMax.Min,
                Max = minMax.Max
            };
        }
        catch (Exception e)
        {
            Console.WriteLine("not found min-max in db, will recalculate it");
        }

        return CalcMinMax(imageData);
    }

    private static ImageMinMax CalcMinMax(float[] image)
    {
        double min = image[0];
        double max = image[0];
        foreach (var v in image)
        {
            if (v < min && v != 0)
            {
                min = v;
            }

            if (v > max)
            {
                max = v;
            }
        }

        return new ImageMinMax
        {
            Min = min,
            Max = max
        };
    }

    /// <summary>
    /// 根据ScanId获取对应的一对图像, 默认返回骨密度和体成分。如果需要返回高低能，但是又不存在这些图的话，会返回骨密度和体成分
    /// </summary>
    /// <param name="scanId">scanId</param>
    /// <param name="isHighLowPair">是否为高低能，默认不是，即使用骨密度和体成分对</param>
    /// <param name="token"></param>
    /// <returns></returns>
    /// <exception cref="Exception"></exception>
    public async Task<BmdAndCompositionImage> GetDoubleEnergyImageByScanId(Guid scanId, bool isHighLowPair = false, CancellationToken token = default)
    {

        ValueTuple<Guid,Guid,Guid, Guid?> images;
        try
        {
            var q = from scanResult in _db.Scan.ScanResults
                    join image in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals image.Id
                    where scanResult.Id == scanId
                    select image;
            var qq = await q.SingleAsync(token);
            images = new ValueTuple<Guid, Guid, Guid, Guid?>(qq.AvgLowEnergyImageId,qq.AvgHighEnergyImageId, qq.HighEnergyImageId, qq.LowEnergyImageId);
        }
        catch (Exception e)
        {
            throw new Exception($"Failed get scan result for ({scanId}) while querying double-energy image", e);
        }
        var avgLow = await GetBmdImageByImageId(images.Item1, token);
        var avgHigh = await GetBmdImageByImageId(images.Item2, token);
        var high = await GetBmdImageByImageId(images.Item3, token);
        var low = images.Item4 == null ? null : await GetBmdImageByImageId(images.Item4.Value, token);
        return new BmdAndCompositionImage
        {
            ScanId = scanId,
            Low = avgLow,
            High = avgHigh,
            BmdImage = high,
            CompositionImage = low
        };
    }
    
    public async Task<FullBodyExtraPngImage> GetFullBodyExtraPngImageByScanId(Guid scanId, CancellationToken token = default)
    {
        var q = from scanResult in _db.Scan.ScanResults
                join image in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals image.Id
                where scanResult.Id == scanId
                select new { image.BonePngId, image.TissuePngId, image.TsuPerFatPngId, image.BoneTsuPngId };
        var qq = await q.SingleAsync(token);
        var bonePng = await GetPngImageByImageId(qq.BonePngId, token);
        var tissuePng = await GetPngImageByImageId(qq.TissuePngId, token);
        var tsuPerFatPng = await GetPngImageByImageId(qq.TsuPerFatPngId, token);
        var boneTsuPng = await GetPngImageByImageId(qq.BoneTsuPngId, token);
        return new FullBodyExtraPngImage
        {
            BonePng = bonePng,
            TissuePng = tissuePng,
            TsuPerFatPng = tsuPerFatPng,
            BoneTsuPng = boneTsuPng
        };
    }
    
    public async Task<byte[]> GetPngImageByImageId(Guid? imageId, CancellationToken token = default)
    {
        if (imageId is null)
        {
            return [];
        }
        var wrapper = await _storage.Storage.Blob.Find.FindBinaryDataOnlyAsync(imageId.Value, token);
        return await wrapper.ToArrayAsync(token);
    }

    public async Task<BmdAndCompositionImage> GetFixedBmdImage(Guid scanId, Guid reconId, ScanType scanType)
    {
        ValueTuple<Guid, Guid?> images;
        try
        {
            var q = from scanResult in _db.Scan.ScanResults
                join image in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals image.Id
                where scanResult.Id == scanId
                select new { image.HighEnergyImageId, image.LowEnergyImageId };
            var qq = await q.SingleAsync();
            images = new ValueTuple<Guid, Guid?>(qq.HighEnergyImageId, qq.LowEnergyImageId);
        }
        catch (Exception e)
        {
            throw new Exception($"Failed get scan result for ({scanId}) while querying double-energy image", e);
        }

        var bmd = await GetFixImg(images.Item1, reconId, true, scanType);
        var tsu = images.Item2 != null ? await GetFixImg(images.Item2.Value, reconId, false, scanType) : null;
        return new BmdAndCompositionImage
        {
            ScanId = scanId,
            Low = tsu,
            High = bmd,
            BmdImage = bmd,
            CompositionImage = tsu
        };
    }

    public async Task<ValueTuple<Guid, Guid?>> GetDoubleEnergyImageIdByScanId(Guid scanId, CancellationToken token = default)
    {
        var q = from scanResult in _db.Scan.ScanResults
                join image in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals image.Id
                where scanResult.Id == scanId
                select new { image.HighEnergyImageId, image.LowEnergyImageId };
        var qq = await q.SingleAsync(token);
        return new ValueTuple<Guid, Guid?>(qq.HighEnergyImageId, qq.LowEnergyImageId);
    }
    public async Task<ReconImage> GetHighEnergyImageByScanId(Guid scanId, CancellationToken token = default)
    {
        try
        {
            var images = await GetDoubleEnergyImageIdByScanId(scanId,token);
            return await GetBmdImageByImageId(images.Item1, token);
        }
        catch (Exception e)
        {
            throw new Exception($"Failed get scan result for ({scanId}) while querying double-energy image", e);
        }
    }

    public async Task<ReconImage> GetLowAvgEnergyImageByScanId(Guid scanId, CancellationToken token = default)
    {
        try
        {
            var lowAvgImageId = await (
                from scanResult in _db.Scan.ScanResults
                join image in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals image.Id
                where scanResult.Id == scanId
                select image.AvgLowEnergyImageId).SingleAsync(token);
            return await GetBmdImageByImageId(lowAvgImageId, token);
        }
        catch (Exception e)
        {
            throw new Exception($"Failed get scan result for ({scanId}) while querying double-energy image", e);
        }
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