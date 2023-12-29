using System.Reactive.Linq;
using System.Runtime.InteropServices;
using BMD.Cache;
using BMD.SignalRHub;
using DataModel;
using DataModel.Types;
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

        async void OnImage((Guid, BmdAndCompositionImage) imgTuple)
        {
            await _notificator.PushImage(imgTuple.Item2);
        }

        _reconService.AccumulatedBmdImageStream().Subscribe(OnImage);
        
        // save image when recon done
        _reconService.BmdImageStream().Subscribe(async imgTuple =>
            {
                var (reconId, img) = imgTuple;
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
                    _logger.LogError("clean recon dir({}) failed: {}", reconDir, e.Message);
                }
            }, 
            e =>
            {
                _logger.LogError("BmdImageStream failed with exception: {E}", e);
            }, () => {Console.WriteLine("bmd image stream completed");}
        );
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
            await UploadBmdImage(image.CompositionImage, localStorage);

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
            var hs = MemoryMarshal.Cast<short, byte>(image.ImageData.AsSpan()).ToArray();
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