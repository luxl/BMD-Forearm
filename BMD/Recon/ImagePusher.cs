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
        
        // 根据配置决定推送高能图还是骨密度图
        var useHighImg = BMD.Utils.IsShowHighImg(config);

        async void OnImage(((Guid, ScanContext), BmdAndCompositionImage) imgTuple)
        {
            var imgs = imgTuple.Item2;
            if (useHighImg)
            {
                await _notificator.PushImage(new BmdAndCompositionImage
                {
                    ScanId = imgs.ScanId,
                    BmdImage = imgs.HighImg ?? imgs.BmdImage,
                    CompositionImage = imgs.LowImg ?? imgs.CompositionImage,
                });
            }
            else
            {
                await _notificator.PushImage(imgTuple.Item2);
            }
        }
        
        
        
        // save image when recon done
        _reconService.BmdImageStream().Subscribe(async imgTuple =>
            {
                var ((reconId, scanContext), img) = imgTuple;
                
                // crop recon image(when scan is completed in advance), do not need to do this if finished as expected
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
                    var cropMeta = CalculateCropStartOffsetAndLength(img.BmdImage.ImageMeta, scanContext, rowNum);
                    img = img with
                    {
                        BmdImage = CropReconImage(cropMeta, img.BmdImage),
                        CompositionImage = CropReconImage(cropMeta, img.CompositionImage),
                        HighImg = img.HighImg is null ? null : CropReconImage(cropMeta, img.HighImg),
                        LowImg = img.LowImg is null ? null : CropReconImage(cropMeta, img.LowImg),
                        FullBodyExtraImage = img.FullBodyExtraImage is null
                            ? null
                            : img.FullBodyExtraImage with
                            {
                                FatImage = CropReconImage(cropMeta, img.FullBodyExtraImage.FatImage),
                                LeanImage = CropReconImage(cropMeta, img.FullBodyExtraImage.LeanImage)
                            }
                    };
                }
                
                
                using var scope = _serviceProvider.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        
                // save to cache
                _imageCache.BmdImageCache.Set(img.CompositionImage.ImageMeta.Image.Id,img.CompositionImage);
                _imageCache.BmdImageCache.Set(img.BmdImage.ImageMeta.Image.Id, img.BmdImage);
                if (img.HighImg != null) _imageCache.BmdImageCache.Set(img.HighImg.ImageMeta.Image.Id, img.HighImg);
                if (img.LowImg != null)
                {
                    _imageCache.BmdImageCache.Set(img.LowImg.ImageMeta.Image.Id, img.LowImg);
                }

                // save to db 
                // 上传高低能图到数据库，全身的extra image(如果有的话)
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

    private ((int startOffset, int dataLength), (ushort targetY, float pixelSize)) CalculateCropStartOffsetAndLength(IStorage.Image.ImageMeta meta, ScanContext scanContext, int rowNum)
    {
        // calculate corp buff size
        var actualX = meta.Shape.X;
        var actualY = meta.Shape.Z;
        var pixelSize = meta.Affine.M33 / actualY;
        var expectedY = Math.Floor(Math.Abs(scanContext.ScanParam.RowScanPositions.Last().YPos -
                                            scanContext.ScanParam.RowScanPositions.First().YPos) / pixelSize);
        var x = (actualY - expectedY) * pixelSize;
        var targetY = (ushort)Math.Floor((Math.Abs(scanContext.ScanParam.RowScanPositions[rowNum].YPos -
                                                   scanContext.ScanParam.RowScanPositions.First().YPos) + x) /
                                         pixelSize);
        var dataLength = actualX * targetY;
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
        return ((startOffset, dataLength), (targetY, pixelSize));
    }
    
    // crop recon image
    private ReconImage CropReconImage(((int, int), (ushort, float)) cropMeta ,ReconImage img)
    {
        var ((startOffset, dataLength), (targetY, pixelSize)) = cropMeta;
        var newImgBuff = new float[dataLength];
        Buffer.BlockCopy(img.ImageData, startOffset * sizeof(float), newImgBuff, 0, dataLength * sizeof(float));
        // deep copy and update meta
        var newMeta = new IStorage.Image.ImageMeta(new ImageSchema.Image
        {
            Id = img.ImageMeta.Image.Id,
            DataType = img.ImageMeta.Image.DataType,
        }, new ImageSchema.ImageAffine
        {
            Id = img.ImageMeta.Affine.Id,
            M11 = img.ImageMeta.Affine.M11,
            M12 = img.ImageMeta.Affine.M12,
            M13 = img.ImageMeta.Affine.M13,
            M21 = img.ImageMeta.Affine.M21,
            M22 = img.ImageMeta.Affine.M22,
            M23 = img.ImageMeta.Affine.M23,
            M31 = img.ImageMeta.Affine.M31,
            M32 = img.ImageMeta.Affine.M32,
            M33 = img.ImageMeta.Affine.M33,
            M14 = img.ImageMeta.Affine.M14,
            M24 = img.ImageMeta.Affine.M24,
            M34 = img.ImageMeta.Affine.M34,
            M41 = img.ImageMeta.Affine.M41,
            M42 = img.ImageMeta.Affine.M42,
            M43 = img.ImageMeta.Affine.M43,
            M44 = img.ImageMeta.Affine.M44
        }, new ImageSchema.ImageShape
        {
            Id = img.ImageMeta.Shape.Id,
            X = img.ImageMeta.Shape.X,
            Y = img.ImageMeta.Shape.Y,
            Z = img.ImageMeta.Shape.Z
        }, new ImageSchema.ImageScale
        {
            Id = img.ImageMeta.Scale.Id,
            Scale = img.ImageMeta.Scale.Scale
        })
        {
            Shape =
            {
                Z = targetY
            },
            Affine =
            {
                M33 = pixelSize * targetY
            }
        };
        return img with {ImageData = newImgBuff, ImageMeta = newMeta};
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
            await UploadReconImage(image.BmdImage, localStorage);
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

            await UploadReconImage(image.CompositionImage, localStorage);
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

            if (image.HighImg is not null)
            {
                await UploadReconImage(image.HighImg, localStorage);
                await db.Image.ImageMinMaxes.InsertOrUpdateAsync(() => new ImageSchema.ImageMinMax
                {
                    Id = image.HighImg.ImageMeta.Image.Id,
                    Min = image.HighImg.ImageMinMax.Min,
                    Max = image.HighImg.ImageMinMax.Max
                }, v => new ImageSchema.ImageMinMax
                {
                    Id = image.HighImg.ImageMeta.Image.Id,
                    Min = image.HighImg.ImageMinMax.Min,
                    Max = image.HighImg.ImageMinMax.Max
                });
            }

            if (image.LowImg is not null)
            {
                await UploadReconImage(image.LowImg, localStorage);
                await db.Image.ImageMinMaxes.InsertOrUpdateAsync(() => new ImageSchema.ImageMinMax
                {
                    Id = image.LowImg.ImageMeta.Image.Id,
                    Min = image.LowImg.ImageMinMax.Min,
                    Max = image.LowImg.ImageMinMax.Max
                }, v => new ImageSchema.ImageMinMax
                {
                    Id = image.LowImg.ImageMeta.Image.Id,
                    Min = image.LowImg.ImageMinMax.Min,
                    Max = image.LowImg.ImageMinMax.Max
                });
            }

            if (image.FullBodyExtraImage is not null)
            {
                await UploadReconImage(image.FullBodyExtraImage.FatImage, localStorage);
                await db.Image.ImageMinMaxes.InsertOrUpdateAsync(() => new ImageSchema.ImageMinMax
                {
                    Id = image.FullBodyExtraImage.FatImage.ImageMeta.Image.Id,
                    Min = image.FullBodyExtraImage.FatImage.ImageMinMax.Min,
                    Max = image.FullBodyExtraImage.FatImage.ImageMinMax.Max
                }, v => new ImageSchema.ImageMinMax
                {
                    Id = image.FullBodyExtraImage.FatImage.ImageMeta.Image.Id,
                    Min = image.FullBodyExtraImage.FatImage.ImageMinMax.Min,
                    Max = image.FullBodyExtraImage.FatImage.ImageMinMax.Max
                });
                
                await UploadReconImage(image.FullBodyExtraImage.LeanImage, localStorage);
                await db.Image.ImageMinMaxes.InsertOrUpdateAsync(() => new ImageSchema.ImageMinMax
                {
                    Id = image.FullBodyExtraImage.LeanImage.ImageMeta.Image.Id,
                    Min = image.FullBodyExtraImage.LeanImage.ImageMinMax.Min,
                    Max = image.FullBodyExtraImage.LeanImage.ImageMinMax.Max
                }, v => new ImageSchema.ImageMinMax
                {
                    Id = image.FullBodyExtraImage.LeanImage.ImageMeta.Image.Id,
                    Min = image.FullBodyExtraImage.LeanImage.ImageMinMax.Min,
                    Max = image.FullBodyExtraImage.LeanImage.ImageMinMax.Max
                });
                
                // upload png images as blob
                await UploadBlob(image.FullBodyExtraImage.BonePng.Id, image.FullBodyExtraImage.BonePng.Data,
                    localStorage, "FullBody Bone PNG Image");
                await UploadBlob(image.FullBodyExtraImage.TissuePng.Id, image.FullBodyExtraImage.TissuePng.Data,
                    localStorage, "FullBody Tissue PNG Image");
                await UploadBlob(image.FullBodyExtraImage.TsuPerFatPng.Id, image.FullBodyExtraImage.TsuPerFatPng.Data,
                    localStorage, "FullBody TsuPerFat PNG Image");
                await UploadBlob(image.FullBodyExtraImage.BoneTsuPng.Id, image.FullBodyExtraImage.BoneTsuPng.Data,
                    localStorage, "FullBody BoneTsu PNG Image");
            }

            var doubleEnergyId = Guid.NewGuid();
            await UpdateDb(db, image.ScanId, doubleEnergyId, 
                image);
        }
        catch (Exception e)
        {
            _logger.LogError("Upload double energy image failed, {E}", e);
        }

    }

    private async Task UploadReconImage(ReconImage image, LocalStorage.LocalStorage storage)
    {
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

    private async Task UploadBlob(Guid blobId, byte[] blobData, LocalStorage.LocalStorage storage, string? description = null)
    {
        try
        {
            await storage.SubTodayDateDirectory().SubDirectory("image").Storage.Blob.Save.SaveAsync(
                new IStorage.Blob.SaverParameters(
                    blob: new(
                        id: blobId,
                        blobType: DataModel.Types.Blob.BlobType.HQLImage,
                        description: description ?? "FullBody PNG Image"
                    ),
                    dataStream: new MemoryStream(blobData)
                ), new CancellationToken());
        }
        catch (Exception e)
        {
            var newE = new Exception("Upload blob to storage failed", e);
            throw newE;
        }
    }

    private async Task UpdateDb(BmdDb db, Guid scanId, Guid doubleEnergyId, BmdAndCompositionImage image)
    {
        try
        {
            await db.BeginTransactionAsync();
            await db.Scan.ResultEnergyImages.InsertAsync(() => new ScanSchema.ResultEnergyImage
            {
                Id = doubleEnergyId,
                HighEnergyImageId = image.BmdImage.ImageMeta.Image.Id,
                LowEnergyImageId = image.CompositionImage.ImageMeta.Image.Id,
                HighImgId = image.HighImg == null ? null : image.HighImg.ImageMeta.Image.Id,
                LowImgId = image.LowImg == null ? null : image.LowImg.ImageMeta.Image.Id,
                FatImageId = image.FullBodyExtraImage == null ? null : image.FullBodyExtraImage.FatImage.ImageMeta.Image.Id,
                LeanImageId = image.FullBodyExtraImage == null ? null : image.FullBodyExtraImage.LeanImage.ImageMeta.Image.Id,
                BonePngId = image.FullBodyExtraImage == null ? null : image.FullBodyExtraImage.BonePng.Id,
                TissuePngId = image.FullBodyExtraImage == null ? null : image.FullBodyExtraImage.TissuePng.Id,
                TsuPerFatPngId = image.FullBodyExtraImage == null ? null : image.FullBodyExtraImage.TsuPerFatPng.Id,
                BoneTsuPngId = image.FullBodyExtraImage == null ? null : image.FullBodyExtraImage.BoneTsuPng.Id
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