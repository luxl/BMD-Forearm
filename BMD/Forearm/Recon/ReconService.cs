using BMD.Forearm.Scan;
using BMD.Recon;
using BMD.SignalRHub;
using DataModel;
using LinqToDB;
using Newtonsoft.Json;
using Storage;
using System.Diagnostics;
using System.Reactive;
using System.Reactive.Linq;
using System.Runtime.InteropServices;
using BMD.Forearm.QA;

namespace BMD.Forearm.Recon
{
    public class ReconService
    {
        private readonly IConfiguration _configuration;
        private readonly IServiceScopeFactory serviceScopeFactory;
        private readonly ILogger<ReconService> logger;
        private readonly int[] defAlgRequiredFrame;
        private readonly LocalStorage.LocalStorage localStorage;
        public ReconService(IServiceScopeFactory serviceScopeFactory, ILogger<ReconService> logger, ScanService scanService,
            IPushImage notificator, EventNotificator eventNotificator, IConfiguration configuration, LocalStorage.LocalStorage localStorage)
        {
            this.serviceScopeFactory = serviceScopeFactory;
            this.logger = logger;
            _configuration = configuration;
            this.localStorage = localStorage;
            // var lowEnergyInterestedFrames = _configuration.GetSection("InterestedFrames").GetSection("Low").Get<int[]>()!;
            // var highEnergyInterestedFrames = _configuration.GetSection("InterestedFrames").GetSection("High").Get<int[]>()!;
            // //通过实验得出需要以下几帧图像，这里是对应帧的 index
            // defAlgRequiredFrame = lowEnergyInterestedFrames.Concat(highEnergyInterestedFrames).ToArray();
            var lowEnergyRelativeIndices = Enumerable.Range(0, 4).ToArray(); // [0, 1, 2, 3]
            var highEnergyRelativeIndices = Enumerable.Range(4, 4).ToArray(); // [4, 5, 6, 7]
            // defAlgRequiredFrame 现在存储的就是这些相对索引
            defAlgRequiredFrame = lowEnergyRelativeIndices.Concat(highEnergyRelativeIndices).ToArray();

            SubscribeReconOb(scanService.ScanDataOb.SelectMany(s => s.Where(s => s.Result.Image.Data.Length > 0).Catch<(Guid ScanId, Guid ReconId, DetectorReturn Result), Exception>(e =>
            {
                logger.LogError($"ScanDataOb error : {e.Message}");
                return Observable.FromAsync(c => eventNotificator.Notify(new ReconFailed())).SelectMany(Observable.Empty<(Guid ScanId, Guid ReconId, DetectorReturn Result)>());
            })), notificator, eventNotificator);
        }

        private void SubscribeReconOb(IObservable<(Guid ScanId, Guid ReconId, DetectorReturn Result)> rawDataOb, IPushImage notificator, EventNotificator eventNotificator)
        => rawDataOb
            .Do(v => logger.LogInformation("do rawDataOb"))
            .Select(r =>
                ReconObservable(r.ScanId, r.ReconId, r.Result)
                .SelectMany(r => Observable.FromAsync(notificator.PushImage(r).WaitAsync))
                .SelectMany(_ => Observable.FromAsync(c => eventNotificator.Notify(new ReconDone())))
                .Catch<Unit, Exception>(e =>
                    Observable.FromAsync(c => eventNotificator.Notify(new ReconFailed()))
                        .Do(_ => logger.LogError(e, $"SubscribeReconOb Error : {e.Message}"))
                )
            )
            .Switch()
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
        private static async Task UpdateDb(BmdDb db, Guid scanId, Guid doubleEnergyId, Guid avgLowId, Guid avgHighId, Guid bmdImgId, Guid compositionImgId)
        {
            try
            {
                await db.BeginTransactionAsync();
                await db.Scan.ResultEnergyImages.InsertAsync(() => new ScanSchema.ResultEnergyImage
                {
                    Id = doubleEnergyId,
                    AvgLowEnergyImageId = avgLowId,
                    AvgHighEnergyImageId = avgHighId,
                    HighEnergyImageId = bmdImgId,
                    LowEnergyImageId = compositionImgId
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
            // var localStorage = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<LocalStorage.LocalStorage>();

            Task SaveMinMax(ReconImage img)
            {
                return db.Image.ImageMinMaxes.InsertOrUpdateAsync(() => new ImageSchema.ImageMinMax
                {
                    Id = img.ImageMeta.Image.Id,
                    Min = img.ImageMinMax.Min,
                    Max = img.ImageMinMax.Max
                }, v => new ImageSchema.ImageMinMax
                {
                    Id = img.ImageMeta.Image.Id,
                    Min = img.ImageMinMax.Min,
                    Max = img.ImageMinMax.Max
                });
            }
            try
            {
                await UploadBmdImage(image.BmdImage, localStorage);
                await SaveMinMax(image.BmdImage);

                await UploadBmdImage(image.Low, localStorage);
                await SaveMinMax(image.Low);

                await UploadBmdImage(image.High, localStorage);
                await SaveMinMax(image.High);

                await UploadBmdImage(image.CompositionImage, localStorage);
                await SaveMinMax(image.CompositionImage);

                var doubleEnergyId = Guid.NewGuid();
                await UpdateDb(db, image.ScanId, doubleEnergyId,
                    image.Low.ImageMeta.Image.Id,
                    image.High.ImageMeta.Image.Id,
                    image.BmdImage.ImageMeta.Image.Id,
                    image.CompositionImage.ImageMeta.Image.Id);
            }
            catch (Exception e)
            {
                logger.LogError("Upload double energy image failed, {E}", e);
            }
        }

        private static ReconImage ToReconImage(Scan.Image img)
        {
            static float[] ToFloat(byte[] arr)
            {
                var sarr = arr.Select(v => (float)v).ToArray();
                return sarr;
            }

            var imgId = Guid.NewGuid();
            float[] data = ToFloat(img.Data.Last());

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
        
        //A temporary dir use to save input params
        private static DirectoryInfo TmpDir(Guid reconId) => new DirectoryInfo(Path.GetTempPath()).CreateSubdirectory("recon").CreateSubdirectory(reconId.ToString());
        private Task<string[]> SaveAndGetDefImagePaths(DirectoryInfo dir, byte[][] data) => /*Task.FromResult<string[]>([
            "C:\\Users\\abell\\Desktop\\hui\\20240308185221\\41.data",
            "C:\\Users\\abell\\Desktop\\hui\\20240308185221\\42.data",
            "C:\\Users\\abell\\Desktop\\hui\\20240308185221\\43.data",
            "C:\\Users\\abell\\Desktop\\hui\\20240308185221\\44.data",
            "C:\\Users\\abell\\Desktop\\hui\\20240308185221\\88.data",
            "C:\\Users\\abell\\Desktop\\hui\\20240308185221\\89.data",
            "C:\\Users\\abell\\Desktop\\hui\\20240308185221\\90.data",
            "C:\\Users\\abell\\Desktop\\hui\\20240308185221\\91.data"
            ]);*/
        Task.WhenAll(defAlgRequiredFrame
                                .Select(async i =>
                                {
                                    try
                                    {
                                        var path = Path.Combine(dir.FullName, $"{i}.data");
        logger.LogInformation($"write frame {i} with length {data[i].Length} to {path}");

                                        await File.WriteAllBytesAsync(path, data[i]);
        logger.LogInformation($"write frame {i} done");
                                        return path;
                                    }
                                    catch (Exception e)
                                    {
                                        logger.LogError($"write frame {i} fail with exception {e.Message} in recon service, data-length: {data.Length}");
                                        throw;
                                    }
                                }));
    private async Task<ReconAlgParam> GenerateReconAlgParam(BmdDb db, DirectoryInfo dir, Guid scanId, Guid reconId, DetectorReturn scanDoneParam, CancellationToken cancel)
    {  
        logger.LogInformation("start generate recon alg param");
        var patientQuery = from protocolScan in db.Scan.ProtocolScans
            join studyProtocol in db.GetTable<ProtocolSchema.StudyProtocol>() on protocolScan.ProtocolId equals
                studyProtocol.ProtocolId
            join study in db.GetTable<StudySchema.Study>() on studyProtocol.StudyId equals study.Id
            join patient in db.GetTable<PatientSchema.Patient>() on study.PatientId equals patient.Id
            where protocolScan.ScanId == scanId
            select patient;
        var p = await patientQuery.FirstOrDefaultAsync(cancel);
        
        var scanType = await db.Scan.Scans.Where(s => s.Id == scanId).Select(s => s.ScanType).SingleAsync(cancel);
        var flatFieldPath = await FlatFieldDataManager.WriteFlatFieldDataToFile(db, logger);
        logger.LogInformation("generate recon alg param done");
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
                    Shape = scanDoneParam.Image.Shape with {X = scanDoneParam.Image.Shape.Y, Y = scanDoneParam.Image.Shape.X},
                    PixelSize = scanDoneParam.Image.PixelSize
                },
                TubePayload = scanDoneParam.TubePayload,
                ImageDataPaths = await SaveAndGetDefImagePaths(dir,
                    scanDoneParam.Image.Data),
                FlatField = new FlatFieldInfo
                {
                    DarkImg = flatFieldPath.DarkDataPath,
                    LightLowImg = flatFieldPath.LightLowEnergyDataPath,
                    LightHighImg = flatFieldPath.LightHighEnergyDataPath,
                    Meta = new FlatFieldMeta
                    {
                        DataType = "<f4",
                        Shape = scanDoneParam.Image.Shape with {X = scanDoneParam.Image.Shape.Y, Y = scanDoneParam.Image.Shape.X},
                    }
                }
            },
            Result = new ReconAlgResultParam
            {
                MetaPath = Path.Combine(dir.FullName,
                    $"result.meta"),
                LowAvgImgPath = Path.Combine(dir.FullName,
                    $"low-avg.data"),
                HighAvgImgPath = Path.Combine(dir.FullName,
                    $"high-avg.data"),
                ImageBMDPath = Path.Combine(dir.FullName,
                    $"result-bmd.data"),
                ImageTissuePath = Path.Combine(dir.FullName,
                    $"result-tissue.data")
            },
            PatientName = p?.Name ?? "Null"
        };
    }

        private static ReconImage ToReconImage(Guid imgId, byte[] data, ReconAlgResultImageMeta meta, ReconAlgResultBoneThreshold minmax)
        {
            return new ReconImage
            {
                ImageData = ToFloatArray(data, meta),
                ImageMinMax = new ImageMinMax
                {
                    Min = minmax.Vmin,
                    Max = minmax.Vmax
                },
                ImageMeta = new(
                    image: new()
                    {
                        Id = imgId,
                        DataType = meta.Meta.DataType
                    },
                    affine: new ImageSchema.ImageAffine
                    {
                        Id = imgId,
                        M11 = (float)(meta.Meta.Shape.X * meta.Meta.PixelSize.X),
                        M12 = 0,
                        M13 = 0,
                        M14 = 0,
                        M21 = 0,
                        // !
                        M22 = 1,//meta.Meta.Shape.Z * meta.Meta.PixelSize.Z,

                        M23 = 0,
                        M24 = 0,
                        M31 = 0,
                        M32 = 0,
                        // !
                        M33 = (float)(meta.Meta.Shape.Y * meta.Meta.PixelSize.Y),
                        M34 = 0,
                        M41 = 0,
                        M42 = 0,
                        M43 = 0,
                        M44 = 1
                    },
                    shape: new ImageSchema.ImageShape
                    {
                        Id = imgId,
                        X = (ushort)meta.Meta.Shape.X,
                        Y = 1,
                        Z = (ushort)meta.Meta.Shape.Y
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
            if (meta.Meta.DataType == "<f4")
            {
                float[] floats = new float[array.Length / 4];
                for (int i = 0; i < floats.Length; i++)
                    floats[i] = BitConverter.ToSingle(array, i * 4);
                return floats;
            }
            else
            {
                throw new NotImplementedException(meta.Meta.DataType);
            }
        }

        private IObservable<BmdAndCompositionImage> DoReconObservable(Guid scanId, Guid reconId, DetectorReturn scanDoneParam)
            => Observable.FromAsync(async c =>
            {
                using var scope = serviceScopeFactory.CreateScope();
                await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();

                // ensure tmp dir is created and clean
                //CreateOrEmptyTmpDir();
                var dir = TmpDir(reconId);
                var reconInput = await GenerateReconAlgParam(db, dir, scanId, reconId, scanDoneParam, c);

                var jsonInput = JsonConvert.SerializeObject(reconInput);
                var configPath = Path.Combine(dir.FullName, "config.json");
                await File.WriteAllTextAsync(configPath, jsonInput, c);

                //TODO:  waiting alg processing

                logger.LogInformation("start forearm recon process");
                var algDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "recon");
                var processInfo = new ProcessStartInfo
                {
                    FileName = Path.Combine(algDir, RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ?  "forearm.exe" : "forearm"),
                    WorkingDirectory = algDir,
                    Arguments = $"\"{configPath}\"",
                    CreateNoWindow = true,
                    UseShellExecute = false,
                    RedirectStandardError = true,
                    RedirectStandardOutput = true,
                };

                var process = Process.Start(processInfo) ?? throw new Exception("alg process is null");
                var errorOutPut = await process.StandardError.ReadToEndAsync(c);
                var stdOutput = await process.StandardOutput.ReadToEndAsync(c);

                await process.WaitForExitAsync(c);
                logger.LogInformation($"forearm recon process exited with code: {process.ExitCode}");

                if (process.ExitCode != 0)
                {
                    throw new Exception($"alg process fail with code {process.ExitCode}\nError: {errorOutPut}\nOutput: {stdOutput}");
                }

                var bmdImg = await File.ReadAllBytesAsync(reconInput.Result.ImageBMDPath, c);
                var lowAvgImg = await File.ReadAllBytesAsync(reconInput.Result.LowAvgImgPath, c);
                var highAvgImg = await File.ReadAllBytesAsync(reconInput.Result.HighAvgImgPath, c);
                var tissueAvgImg = await File.ReadAllBytesAsync(reconInput.Result.ImageTissuePath, c);

                var metaStr = await File.ReadAllTextAsync(reconInput.Result.MetaPath, c);
                var meta = JsonConvert.DeserializeObject<ReconAlgResultImageMeta>(metaStr) ?? throw new Exception("Deserialize meta failed!");

                var result = new BmdAndCompositionImage
                {
                    ScanId = scanId,
                    Low = ToReconImage(Guid.NewGuid(), lowAvgImg, meta, meta.LowImg),
                    High = ToReconImage(Guid.NewGuid(), highAvgImg, meta, meta.HighImg),
                    BmdImage = ToReconImage(Guid.NewGuid(), bmdImg, meta, meta.BoneImg),
                    CompositionImage = ToReconImage(Guid.NewGuid(), tissueAvgImg, meta, meta.TissueImg),
                };

                return result;
            });

        private IObservable<BmdAndCompositionImage> ReconObservable(Guid scanId, Guid reconId, DetectorReturn scanDoneParam)
            =>
                DoReconObservable(scanId, reconId, scanDoneParam)
                .SelectMany(result => Observable.Using(serviceScopeFactory.CreateScope,
                    scope =>
                    {
                        var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        return Observable.FromAsync(UploadDoubleEnergyImage(db, result).WaitAsync);
                    }).Select(_ => result)
                );
    }
}
