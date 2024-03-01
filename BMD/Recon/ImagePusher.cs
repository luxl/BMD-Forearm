using System.Reactive.Linq;
using System.Runtime.InteropServices;
using BMD.Cache;
using BMD.SignalRHub;
using DataModel;
using DataModel.Types;
using DataModel.Types.Scan;
using LinqToDB;
using Storage;


namespace BMD.Recon;

public class ImagePusher
{
    private readonly IReconFlow _reconService;
    private readonly IPushImage _notificator;
    private readonly ILogger<ImagePusher> _logger;
    private readonly IServiceProvider _serviceProvider;
    private readonly IConfiguration _config;
    private readonly ImageCacheService _imageCache;

    public ImagePusher(IReconFlow reconService, IPushImage notificator, ILogger<ImagePusher> logger, IServiceProvider serviceProvider, IConfiguration config, ImageCacheService imageCache, IWebHostEnvironment hostEnvironment)
    {
        _reconService = reconService;
        _notificator = notificator;
        _logger = logger;
        _serviceProvider = serviceProvider;
        _config = config;
        _imageCache = imageCache;

        async void OnImage(((Guid, ScanContext), BmdAndCompositionImage) imgTuple)
        {
            await _notificator.PushImage(imgTuple.Item2);
        }
        
        // save image when recon done
        _reconService.BmdImageStream().Subscribe(async imgTuple =>
            {
                var ((reconId, scanContext), img) = imgTuple;
                
                // clip recon image(when scan is completed in advance), do not need do this if finished as expected
                var rowNum = scanContext.RowScanResult.RowNum;
                logger.LogInformation("rowNum: {N}", rowNum);
                logger.LogInformation("Image Size, X: {X}, Y: {Y}, PixelSize: {P}", 
                    img.BmdImage.ImageMeta.Shape.X, img.BmdImage.ImageMeta.Shape.Z, img.BmdImage.ImageMeta.Affine.M33/img.BmdImage.ImageMeta.Shape.Z);
                foreach (var po in scanContext.ScanParam.RowScanPositions)
                {
                    Console.WriteLine($"yPos: {po.YPos}");
                }

                var isSimulator = BMD.Utils.IsUseSimulator(config);
                if ((rowNum != scanContext.ScanParam.RowScanPositions.Count - 1) && (!isSimulator))
                {
                    _logger.LogInformation("scan end early, need to crop image");
                    var actualX = img.BmdImage.ImageMeta.Shape.X;
                    var actualY = img.BmdImage.ImageMeta.Shape.Z;
                    var pixelSize = img.BmdImage.ImageMeta.Affine.M33 / actualY;
                    var expectedY = Math.Floor(Math.Abs(scanContext.ScanParam.RowScanPositions.Last().YPos -
                                                        scanContext.ScanParam.RowScanPositions.First().YPos) / pixelSize);
                    var x = (actualY - expectedY) * pixelSize;
                    var targetY = (ushort)Math.Floor((Math.Abs(scanContext.ScanParam.RowScanPositions[rowNum].YPos -
                                                               scanContext.ScanParam.RowScanPositions.First().YPos) + x) /
                                                     pixelSize);
                    var dataLength = actualX * targetY;
                    var bmdBuf = new float[dataLength];
                    // copy from end or head depends on scan-type
                    var isDataFromHead = Enum.Parse<ScanType>(scanContext.ScanParam.ScanType) switch
                    {
                        ScanType.RightForearm or ScanType.RightHand => true,
                        _ => false
                    };
                    var startOffset = isDataFromHead switch
                    {
                        true => 0,
                        _ => actualX * actualY - dataLength
                    };
                    Buffer.BlockCopy(img.BmdImage.ImageData, startOffset * sizeof(float), bmdBuf, 0, dataLength * sizeof(float));
                    var tsuBuf = new float[dataLength];
                    Buffer.BlockCopy(img.CompositionImage.ImageData, startOffset * sizeof(float), tsuBuf, 0, dataLength * sizeof(float));
                    // update meta
                    var newBmdMeta = img.BmdImage.ImageMeta;
                    newBmdMeta.Shape.Z = targetY;
                    newBmdMeta.Affine.M33 = pixelSize * targetY;
                    var newTsuMeta = img.CompositionImage.ImageMeta;
                    newTsuMeta.Shape.Z = targetY;
                    newTsuMeta.Affine.M33 = pixelSize * targetY;
                    img = img with { BmdImage = img.BmdImage with { ImageData = bmdBuf, ImageMeta = newBmdMeta }, CompositionImage = img.CompositionImage with { ImageData = tsuBuf, ImageMeta = newTsuMeta }};
                }
                
                
                using var scope = _serviceProvider.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        
                // save to cache
                _imageCache.BmdImageCache.Set(img.CompositionImage.ImageMeta.Image.Id,img.CompositionImage);
                _imageCache.BmdImageCache.Set(img.BmdImage.ImageMeta.Image.Id, img.BmdImage);
        
                // save to db 
                await UploadDoubleEnergyImage(db, _config, img);
                
                // clean tmp recon dir, in production mode
                if (!hostEnvironment.IsProduction()) return;
                var reconDir = Utils.GenerateReconWorkDir(reconId);
                try
                {
                    _logger.LogInformation("clean recon dir");
                    Directory.Delete(reconDir, true);
                }
                catch (Exception e)
                {
                    _logger.LogError("clean recon dir({Dir}) failed: {E}", reconDir, e.Message);
                }
            }, 
            e =>
            {
                _logger.LogError("BmdImageStream failed with exception: {E}", e);
            }, () => {Console.WriteLine("bmd image stream completed");}
        );
        _reconService.AccumulatedBmdImageStream().Subscribe(OnImage);
    }

    private async Task UploadDoubleEnergyImage(BmdDb db, IConfiguration config, BmdAndCompositionImage image)
    {
        _logger.LogInformation("Uploading double-energy image...");
        var storePath = config
            .GetSection("Storage")
            .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
        var storeDir = new DirectoryInfo(storePath);
        
        var localStorage = new LocalStorage.LocalStorage(
            new(
                dB: db,
                storageDirectory: storeDir
            ));
        try
        {
            await UploadBmdImage(image.BmdImage, localStorage);
            await db.Image.ImageMinMaxes.InsertOrUpdateAsync(() => new ImageSchema.ImageMinMax
            {
                Id = image.BmdImage.ImageMeta.Image.Id,
                Min = image.BmdImage.ImageMinMax.Min,
                Max = image.BmdImage.ImageMinMax.Max
            }, v => new ImageSchema.ImageMinMax
            {
                Id = image.BmdImage.ImageMeta.Image.Id,
                Min = image.BmdImage.ImageMinMax.Min,
                Max = image.BmdImage.ImageMinMax.Max
            });

            await UploadBmdImage(image.CompositionImage, localStorage);
            await db.Image.ImageMinMaxes.InsertOrUpdateAsync(() => new ImageSchema.ImageMinMax
            {
                Id = image.CompositionImage.ImageMeta.Image.Id,
                Min = image.CompositionImage.ImageMinMax.Min,
                Max = image.CompositionImage.ImageMinMax.Max
            }, v => new ImageSchema.ImageMinMax
            {
                Id = image.CompositionImage.ImageMeta.Image.Id,
                Min = image.CompositionImage.ImageMinMax.Min,
                Max = image.CompositionImage.ImageMinMax.Max
            });

            var doubleEnergyId = Guid.NewGuid();
            await UpdateDb(db, image.ScanId, doubleEnergyId, 
                image.CompositionImage.ImageMeta.Image.Id,
                image.BmdImage.ImageMeta.Image.Id);
        }
        catch (Exception e)
        {
            _logger.LogError("Upload double energy image failed, {E}", e);
        }

    }

    private async Task UploadBmdImage(ReconImage image, LocalStorage.LocalStorage storage)
    {
        //todo: upsert image scale to database
        try
        {
            var hs = MemoryMarshal.Cast<float, byte>(image.ImageData.AsSpan()).ToArray();
            await storage.SubTodayDateDirectory().SubDirectory("image").Storage.Image.Save.SaveImageAsync(new(
                imageMeta: image.ImageMeta,
                imageBlobParameters: new(
                    dataStream: new MemoryStream(hs),
                    blob: new(
                        id: image.ImageMeta.Image.Id,
                        blobType: DataModel.Types.Blob.BlobType.HQLImage,
                        description: "Image"
                    )
                )
            ), new CancellationToken());
        }
        catch (Exception e)
        {
            var newE = new Exception("Upload image to storage failed", e);
            throw newE;
        }
    }

    private async Task UpdateDb(BmdDb db, Guid scanId, Guid doubleEnergyId, Guid lowImgId, Guid highImgId)
    {
        try
        {
            await db.BeginTransactionAsync();
            await db.Scan.ResultEnergyImages.InsertAsync(() => new ScanSchema.ResultEnergyImage
            {
                Id = doubleEnergyId,
                AvgLowEnergyImageId = lowImgId,
                AvgHighEnergyImageId = highImgId,
                HighEnergyImageId = highImgId,
                LowEnergyImageId = lowImgId
            });
            
            await db.Scan.ScanResults.InsertOrUpdateAsync(() => new ScanSchema.ScanResult
            {
                Id = scanId,
                RawDataBlobId = default,
                ResultEnergyImageId = doubleEnergyId
            }, v => new ScanSchema.ScanResult
            {
                Id = v.Id,
                RawDataBlobId = v.RawDataBlobId,
                ResultEnergyImageId = doubleEnergyId
            });
            await db.CommitTransactionAsync();
        }
        catch (Exception e)
        {
            await db.DisposeTransactionAsync();
            var newE = new Exception("Update Db table scan-result failed", e);
            throw newE;
        }

    }
}