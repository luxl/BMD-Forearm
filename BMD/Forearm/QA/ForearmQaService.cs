using BMD.Forearm.Recon;
using BMD.Forearm.Scan;
using BMD.SignalRHub;
using DataModel;
using DataModel.Types.Scan;
using LinqToDB;
using Newtonsoft.Json;
using System.Diagnostics;
using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using System.Collections.Generic;

namespace BMD.Forearm.QA
{
    public class ForearmQaService
    {
        private readonly ILogger<ForearmQaService> logger;
        private readonly IConfiguration configuration;
        private readonly IServiceProvider services;
        private readonly ScanService scanService;
        private readonly EventNotificator notificator;
        
        private readonly ISubject<Unit> qaCaptureDoneSubject = new Subject<Unit>();
        private readonly Subject<Guid> startQaCaptureSubject = new();

        public async Task<QaHistory?> GetLastQa(CancellationToken cancel)
        {
            using var scope = services.CreateScope();
            await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();

            var qaResult = await db.QualityAssurance.Results.OrderByDescending(q => q.EndDate).FirstOrDefaultAsync(cancel);
            if (qaResult == null)
            {
                return null;
            }
            var qa = await db.QualityAssurance.QualityAssurances.FindSingleAsync(q => q.Id == qaResult.Id, cancel);
            var scanId =
                from qs in db.QualityAssurance.QaScans
                where qs.Id == qa.Id
                select qs.ScanId;

            return new QaHistory
            {
                Qa = qa,
                Result = qaResult,
                ScanId = await scanId.SingleAsync(cancel)
            };
        }

        // private readonly int[] defAlgRequiredFrame = [41, 42, 43, 44, 88, 89, 90, 91];
        private readonly int[] lowEnergyInterestedFrames;
        private readonly int[]  highEnergyInterestedFrames ;

        public ForearmQaService(ILogger<ForearmQaService> logger, IConfiguration configuration, IServiceProvider services, ScanService scanService, EventNotificator notificator)
        {
            this.logger = logger;
            this.configuration = configuration;
            this.services = services;
            this.scanService = scanService;
            this.notificator = notificator;
            
            lowEnergyInterestedFrames = configuration.GetSection("InterestedFrames").GetSection("Low").Get<int[]>()!;
            highEnergyInterestedFrames = configuration.GetSection("InterestedFrames").GetSection("High").Get<int[]>()!;
            
            startQaCaptureSubject.Select(qaId =>
                {
                    return scanService
                        .ScanDataOb
                        .Switch()
                        .Merge(qaCaptureDoneSubject.SelectMany(_ =>
                            //如果采集完成还没 data 出来肯定有问题
                            Observable.Throw<(Guid ScanId, Guid ReconId, DetectorReturn Result)>(
                                new Exception("ScanDataOb has no data given before capture done")))
                        )
                        .Where(s => s.Result.Image.Data.Length > 0)
                        .Take(1)
                        .Do(_ => logger.LogInformation("do qa"))
                        .SelectMany(p => QaCalculateObservable(p.ScanId, p.ReconId, p.Result))
                        .SelectMany(val => Observable.FromAsync(async c =>
                        {
                            using var scope = services.CreateScope();
                            await using var db = scope.ServiceProvider
                                .GetRequiredService<BmdDb>();
                            var qa = await db.QualityAssurance.QualityAssurances.FindSingleAsync(q => q.Id == qaId, c);
                            await using var trans = await db.BeginTransactionAsync(c);
                            var result =
                                $"{{ \"DensityGPerCm\" : {val.QAResult.Bmd}, \"DeviationPerCent\" : {val.QAResult.Ratio * 100} }}";
                            var qaResultEntity = new QualityAssuranceSchema.Result
                            {
                                Id = qaId,
                                EndDate = DateTimeOffset.Now,
                                Result_ = result
                            };
                            await db.InsertAsync(qaResultEntity, token: c);

                            await notificator.Notify(new QaOkMessage
                            {
                                Result = result
                            });

                            qa.State = "Done";
                            await qa.UpdateDbAsync(db, c);

                            await trans.CommitAsync(c);
                        }))
                        .Catch<Unit, Exception>(e => Observable.FromAsync(async c =>
                        {
                            logger.LogError($"qa cal fail {e.Message}");

                            await notificator.Notify(new QaErrorMessage
                            {
                                Message = e.Message
                            });
                        }));
                })
                .Switch()
                .Subscribe();
        }

        private static DirectoryInfo TmpDir(Guid reconId) => new DirectoryInfo(Path.GetTempPath()).CreateSubdirectory("qa").CreateSubdirectory(reconId.ToString());
                //手动改一改
                private static readonly IReadOnlyDictionary<int, int> FrameIndexMap = new Dictionary<int, int>
                {
                    { 140, 0 }, { 141, 1 }, { 142, 2 }, { 143, 3 }, { 296, 4 }, { 297, 5 }, { 298, 6 }, { 299, 7 }
                };

                
        private Task<string[]> SaveAndGetDefImagePaths(int[] interestedFrames, DirectoryInfo dir, byte[][] data) =>
            Task.WhenAll(interestedFrames
                                .Select(async originalFrameNumber => 
                                {
                                    Console.WriteLine($"data length: {data.Length}"); 

                                    int dataArrayIndex;
                                    //使用字典查找实际索引
                                    if (!FrameIndexMap.TryGetValue(originalFrameNumber, out dataArrayIndex))
                                    {
    
                                        logger.LogError($"原始帧号 {originalFrameNumber} 未在预定义的映射表中找到。请检查 interestedFrames的内容。");
                                        throw new ArgumentException($"原始帧号 {originalFrameNumber} 未在预期的映射范围内。");
                                    }

                                    try
                                    {
                                        var path = Path.Combine(dir.FullName, $"{originalFrameNumber}.data"); // 文件名仍使用原始帧号
                                        logger.LogInformation($"write frame {originalFrameNumber} (data index {dataArrayIndex}) with length {data[dataArrayIndex].Length} to {path}");

                                        await File.WriteAllBytesAsync(path, data[dataArrayIndex]); // 使用映射后的索引访问 data 数组
                                        logger.LogInformation($"write frame {originalFrameNumber} done");
                                        return path;
                                    }
                                    catch (Exception e)
                                    {
                                        logger.LogError($"write frame {originalFrameNumber} fail with exception {e.Message}, data-length: {data.Length}");
                                        throw;
                                    }
                                }));
        private async Task<ReconAlgParam> GenerateQaAlgParam(BmdDb db, DirectoryInfo dir, Guid scanId, Guid reconId, DetectorReturn scanDoneParam, CancellationToken cancel)
        {
            var scanType = await db.Scan.Scans.Where(s => s.Id == scanId).Select(s => s.ScanType).SingleAsync(cancel);
            var flatFieldPath = await FlatFieldDataManager.WriteFlatFieldDataToFile(db, logger);
            var interestedFrames = lowEnergyInterestedFrames.Concat(highEnergyInterestedFrames).ToArray();
            
            return new ReconAlgParam
            {
                ScanId = scanId,
                ScanType = "QATest",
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
                    ImageDataPaths = await SaveAndGetDefImagePaths(interestedFrames, dir,
                        scanDoneParam.Image.Data),
                    FlatField = new FlatFieldInfo
                    {
                        DarkImg = flatFieldPath.DarkDataPath,
                        LightLowImg = flatFieldPath.LightLowEnergyDataPath,
                        LightHighImg = flatFieldPath.LightHighEnergyDataPath,
                        Meta = new FlatFieldMeta
                        {
                            DataType = "<f4",
                            Shape = new ImageShape
                            {
                                X = scanDoneParam.Image.Shape.Y,
                                Y = scanDoneParam.Image.Shape.X,
                                Z = 1
                            }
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
                PatientName = "QATest"
            };
        }

        private IObservable<QaOutput> QaCalculateObservable(Guid scanId, Guid reconId, DetectorReturn scanDoneParam)
        => Observable.FromAsync(async c =>
        {
            logger.LogInformation("begin QA calculate");
            using var scope = services.CreateScope();
            await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();

            // ensure tmp dir is created and clean
            //CreateOrEmptyTmpDir();
            var dir = TmpDir(reconId);
            var reconInput = await GenerateQaAlgParam(db, dir, scanId, reconId, scanDoneParam, c);
            logger.LogInformation("QA param generate done");

            var jsonInput = JsonConvert.SerializeObject(reconInput);
            var configPath = Path.Combine(dir.FullName, "config.json");
            await File.WriteAllTextAsync(configPath, jsonInput, c);
            logger.LogInformation("QA config write done");

            logger.LogInformation("begin QA alg process");
            var algDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "recon");
            var processInfo = new ProcessStartInfo
            {
                FileName = Path.Combine(algDir, "forearm.exe"),
                WorkingDirectory = algDir,
                Arguments = $"\"{configPath}\"",
                CreateNoWindow = true,
                UseShellExecute = false,
                RedirectStandardError = true,
                RedirectStandardOutput = true,
            };

            var process = Process.Start(processInfo) ?? throw new Exception("qa alg process is null");
            var errorOutPut = await process.StandardError.ReadToEndAsync(c);
            var stdOutput = await process.StandardOutput.ReadToEndAsync(c);
            await process.WaitForExitAsync(c);
            logger.LogInformation($"QA alg process exited with code {process.ExitCode}");

            if (process.ExitCode != 0)
            {
                throw new Exception($"qa alg process fail with code {process.ExitCode}\nError: {errorOutPut}\nOutput: {stdOutput}");
            }

            var metaStr = await File.ReadAllTextAsync(reconInput.Result.MetaPath, c);
            var output = JsonConvert.DeserializeObject<QaOutput>(metaStr) ?? throw new Exception("Deserialize QaOutput failed!");
            logger.LogInformation("Get QA output done");

            return output;
        });

        public async Task<Guid> StartQACapture(Guid qaId, CancellationToken cancel)
        {
            using var scope = services.CreateScope();
            await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();

            var qa = new QualityAssuranceSchema.QualityAssurance
            {
                Id = qaId,
                State = "Start",
                StartDate = DateTimeOffset.Now,
            };

            await qa.InsertToDbAsync(db, cancel);

            var scan = new ScanSchema.Scan
            {
                Id = Guid.NewGuid(),
                Name = "QATest",
                ScanType = ScanType.WaterModel.ToString(),
                ScanLengthMm = 40,
                ScanWidthMm = 60,
            };

            await scan.InsertToDbAsync(db, cancel: cancel);

            var qaScan = new QualityAssuranceSchema.QaScan
            {
                Id = qaId,
                ScanId = scan.Id
            };

            await db.InsertAsync(qaScan, token: cancel);
            
            startQaCaptureSubject.OnNext(qaId);

            //start scan
            await scanService.StartScan(scan.Id, Guid.NewGuid(), DetectorInit.DefaultParam(scan.Id, configuration), cancel);

            return scan.Id;
        }

        public Task StartQACalculate(Guid qaId, CancellationToken cancel)
        {
            // 用于提示上面的ob采集完成了，如果这时候 scanService.ScanDataOb 里没有值出来需要报错了
            qaCaptureDoneSubject.OnNext(Unit.Default);
            return Task.CompletedTask;
        }

    }
}
