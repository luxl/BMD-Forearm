using BMD.Forearm.Scan;
using BMD.Recon;
using BMD.SignalRHub;
using DataModel;
using FluentMigrator.Runner.Generators.Firebird;
using LinqToDB;
using Newtonsoft.Json;
using Storage;
using System;
using System.Reactive;
using System.Reactive.Linq;
using System.Runtime.InteropServices;

namespace BMD.Forearm.Recon
{
    public class ReconService
    {
        private readonly IServiceScopeFactory serviceScopeFactory;
        private readonly ILogger<ReconService> logger;
        //   private readonly ScanService scanService;
        public ReconService(IServiceScopeFactory serviceScopeFactory, ILogger<ReconService> logger, ScanService scanService, IPushImage notificator, EventNotificator eventNotificator)
        {
            this.serviceScopeFactory = serviceScopeFactory;
            this.logger = logger;
            //this.scanService = scanService;
            SubscribeReconOb(scanService.ScanDataOb, notificator, eventNotificator);
        }

        private void SubscribeReconOb(IObservable<(Guid ScanId, Guid ReconId, DetectorReturn Result)> rawDataOb, IPushImage notificator, EventNotificator eventNotificator)
        => rawDataOb
            .Do(v => logger.LogInformation("do rawDataOb"))
            .SelectMany(r =>
                ReconObservable(r.ScanId, r.ReconId, r.Result)
                .SelectMany(r => Observable.FromAsync(notificator.PushImage(r).WaitAsync))
                .Catch<Unit, Exception>(e =>
                    Observable.FromAsync(c => eventNotificator.Notify(new ReconFailed()))
                        .Do(_ => logger.LogError($"SubscribeReconOb Error : {e.Message}"))
                )
            )
            .Subscribe(Observer.Create<Unit>(v => logger.LogInformation("next"), e => logger.LogError($"error: {e}"), () => logger.LogError("complete")));


        private static async Task UploadBmdImage(ReconImage image, LocalStorage.LocalStorage storage)
        {
            //todo: save image scale to database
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
        private static async Task UpdateDb(BmdDb db, Guid scanId, Guid doubleEnergyId, Guid imgId)
        {
            try
            {
                await db.BeginTransactionAsync();
                await db.Scan.ResultEnergyImages.InsertAsync(() => new ScanSchema.ResultEnergyImage
                {
                    Id = doubleEnergyId,
                    HighEnergyImageId = imgId,
                    LowEnergyImageId = null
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

        private async Task UploadDoubleEnergyImage(BmdDb db, BmdAndCompositionImage image)
        {
            logger.LogInformation("Uploading double-energy image...");
            var localStorage = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<LocalStorage.LocalStorage>();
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

/*                await UploadBmdImage(image.CompositionImage, localStorage);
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
                });*/

                var doubleEnergyId = Guid.NewGuid();
                await UpdateDb(db, image.ScanId, doubleEnergyId,
                    //image.CompositionImage.ImageMeta.Image.Id,
                    image.BmdImage.ImageMeta.Image.Id);
            }
            catch (Exception e)
            {
                logger.LogError("Upload double energy image failed, {E}", e);
            }
        }

        private static ReconImage ToReconImage(Scan.Image img)
        {
            var tofloat = (byte[] arr) =>
            {
                var sarr = arr.Select(v => (float)v).ToArray();
                return sarr;
            };

            var imgId = Guid.NewGuid();
            float[] data = tofloat(img.Data.Last());

            return new ReconImage
            {
                ImageData = data,
                ImageMinMax = new ImageMinMax
                {
                    Min = data.Min(),
                    Max = data.Max()
                },
                ImageMeta = new(
                    image: new ImageSchema.Image()
                    {
                        Id = imgId,
                        DataType = "<f4" //img.DataType
                    },
                    affine: new ImageSchema.ImageAffine
                    {
                        Id = imgId,
                        M11 = img.Affine.M11,
                        M12 = img.Affine.M12,
                        M13 = img.Affine.M13,
                        M14 = img.Affine.M14,
                        M21 = img.Affine.M21,
                        // !
                        M22 = img.Affine.M33,

                        M23 = img.Affine.M23,
                        M24 = img.Affine.M24,
                        M31 = img.Affine.M31,
                        M32 = img.Affine.M32,
                        // !
                        M33 = img.Affine.M22,
                        M34 = img.Affine.M34,
                        M41 = img.Affine.M41,
                        M42 = img.Affine.M42,
                        M43 = img.Affine.M43,
                        M44 = img.Affine.M44
                    },
                    shape: new ImageSchema.ImageShape
                    {
                        Id = imgId,
                        X = (ushort)img.Shape.X,
                        Y = 1,
                        Z = (ushort)img.Shape.Y
                    },
                    scale: new ImageSchema.ImageScale
                    {
                        Id = imgId,
                        Scale = 1
                    })
            };
        }

        //通过实验得出需要以下几帧图像，这里是对应帧的index
        private readonly int[] defAlgRequiredFrame = [41, 42, 43, 44, 88, 89, 90, 91];
        //A temporary dir use to save input params
        private readonly DirectoryInfo tmpDir = new("./forearm-recon-tmp");
        private Task<string[]> SaveAndGetDefImagePaths(byte[][] datas) => 
            Task.WhenAll(defAlgRequiredFrame
                .Select(async i => {
                    var path = Path.Combine(tmpDir.FullName, $"{i}.data");

                    await File.WriteAllBytesAsync(path, datas[i]);

                    return path;
                }));

        private static void Empty(DirectoryInfo directory)
        {
            foreach (FileInfo file in directory.GetFiles()) file.Delete();
            foreach (DirectoryInfo subDirectory in directory.GetDirectories()) subDirectory.Delete(true);
        }

        private void CreateOrEmptyTmpDir()
        {
            // ensure tmp dir is created
            tmpDir.Create();
            // ensure tmp dir is clean
            Empty(tmpDir);
        }

        private async Task<ReconAlgParam> GenerateReconAlgParam(BmdDb db, Guid scanId, Guid reconId, DetectorReturn scanDoneParam, CancellationToken cancel)
        {
            var scanType = await db.Scan.Scans.Where(s => s.Id == scanId).Select(s => s.ScanType).SingleAsync(cancel);
            return new ReconAlgParam
            {
                ScanId = scanId,
                ScanType = scanType,
                Input = new ReconAlgImageParam
                {
                    FrameRate = scanDoneParam.FrameRate,
                    Meta = new ReconAlgImageMetaParam
                    {
                        DataType = scanDoneParam.Image.DataType,
                        Shape = scanDoneParam.Image.Shape,
                        PixelSize = scanDoneParam.Image.PixelSize
                    },
                    TubePayload = scanDoneParam.TubePayload,
                    ImageDataPaths = await SaveAndGetDefImagePaths(scanDoneParam.Image.Data)
                },
                Result = new ReconAlgResultParam
                {
                    MetaPath = Path.Combine(tmpDir.FullName, $"result.meta"),
                    ImageBMD = new() { DataPath = Path.Combine(tmpDir.FullName, $"result-bmd.data") },
                }
            };
        }

        private ReconImage ToReconImage(Guid imgId, float[] data, ReconAlgResultImageMeta meta)
        {
            return new ReconImage
            {
                ImageData = data,
                ImageMinMax = new()
                {
                    Max = meta.BoneThreshold.Vmax,
                    Min = meta.BoneThreshold.Vmin
                },
                ImageMeta = new(
                    image: new()
                    {
                        Id = imgId,
                        DataType = meta.DataType
                    },
                    affine: new ImageSchema.ImageAffine
                    {
                        Id = imgId,
                        M11 = meta.Shape.X * meta.PixelSize.X,
                        M12 = 0,
                        M13 = 0,
                        M14 = 0,
                        M21 = 0,
                        // !
                        M22 = meta.Shape.Z * meta.PixelSize.Z,

                        M23 = 0,
                        M24 = 0,
                        M31 = 0,
                        M32 = 0,
                        // !
                        M33 = meta.Shape.Y * meta.PixelSize.Y,
                        M34 = 0,
                        M41 = 0,
                        M42 = 0,
                        M43 = 0,
                        M44 = 1
                    },
                    shape: new ImageSchema.ImageShape
                    {
                        Id = imgId,
                        X = (ushort)meta.Shape.X,
                        Y = 1,
                        Z = (ushort)meta.Shape.Y
                    },
                    scale: new ImageSchema.ImageScale
                    {
                        Id = imgId,
                        Scale = 1
                    })
            };
        }

        private static float[] ToFloatArray(byte[] array, ReconAlgResultImageMeta meta)
        {
            if(meta.DataType == "<f4")
            {
                float[] floats = new float[array.Length / 4];
                for (int i = 0; i < floats.Length; i++)
                    floats[i] = BitConverter.ToSingle(array, i * 4);
                return floats;
            }
            else
            {
                throw new NotImplementedException(meta.DataType);
            }
        }

        private IObservable<BmdAndCompositionImage> DoReconObservable(Guid scanId, Guid reconId, DetectorReturn scanDoneParam)
            => Observable.FromAsync(async c =>
            {
                await using var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();

                // ensure tmp dir is created and clean
                CreateOrEmptyTmpDir();
                var reconInput = await GenerateReconAlgParam(db, scanId, reconId, scanDoneParam, c);

                //TODO:  waiting alg processing

                //

                /*                var img = await File.ReadAllBytesAsync(reconInput.Result.ImageBMD.DataPath, c);

                                var metaStr = await File.ReadAllTextAsync(reconInput.Result.MetaPath, c);
                                var meta = JsonConvert.DeserializeObject<ReconAlgResultImageMeta>(metaStr) ?? throw new Exception("Deserialize meta failed!");

                                float[] fImage = ToFloatArray(img, meta);

                                var result = new BmdAndCompositionImage
                                {
                                    ScanId = scanId,
                                    BmdImage = ToReconImage(Guid.NewGuid(), fImage, meta),
                                    CompositionImage = null
                                };*/

                var fakeImg = ToReconImage(scanDoneParam.Image);

                var fake = new BmdAndCompositionImage
                {
                    ScanId = scanId,
                    Low = fakeImg,
                    High = fakeImg,
                    BmdImage = fakeImg,
                    CompositionImage = null
                };

                return fake;
            });

        private IObservable<BmdAndCompositionImage> ReconObservable(Guid scanId, Guid reconId, DetectorReturn scanDoneParam)
            =>
                DoReconObservable(scanId, reconId, scanDoneParam)
                .SelectMany(result => Observable.Using(serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>,
                    db => Observable.FromAsync(UploadDoubleEnergyImage(db, result).WaitAsync).Select(_ => result)
                ));
    }
}
