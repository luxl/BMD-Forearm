using System.Diagnostics;
using System.Reactive.Linq;
using System.Reactive.Threading.Tasks;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json.Serialization;
using BMD.Analysis;
using BMD.DeviceControl;
using BMD.Recon;
using BMD.Scan;
using BMDControlClient;
using CommunityToolkit.HighPerformance;
using DataModel;
using DataModel.Types.Blob;
using DataModel.Types.Scan;
using HQLCache;
using LinqToDB;
using Newtonsoft.Json;
using Storage;

namespace BMD.QualityAssurance.QaType;

public record TableRawInput
{
    public string DataPath { get; init; }
}

public record TableRawOutput
{
    public string TableDataPath { get; init; }
}
public record TableDataConfig
{
    public TableRawInput RawData { get; init; }
    public TableRawOutput Result { get; init; }
}

// 病床数据扫描的配置，4套，电流和速度不同
public record TableScanConfig
{
    public required TableDataScanCurrentAndSpeed CurrentAndSpeed { get; init; }
    public required double Current { get; init; }
    public required double Speed { get; init; }
}

public record QaScan
{
    public Guid ID { get; init; }
    public string Type { get; init; }
    public double Length { get; init; }
    public double Width { get; init; }
}

public record Shape
{
    public int X { get; init; }
    public int Y { get; init; }
}

public record ImageConfig
{
    public Guid ID { get; init; }
    public string Type { get; init; }
    public Shape Shape { get; init; }
    public string Path { get; init; }
}

public record ResultConfig
{
    public string ParamPath { get; init; }
    public string MaskPath { get; init; }
}

public record CalibrationConfig
{
    public QaScan QAScan { get; init; }
    public ImageConfig ImageBMD { get; init; }
    public ImageConfig ImageTSU { get; init; }
    public ResultConfig Result { get; init; }
}

public record CalcResult
{
    [JsonPropertyName("BMD")]
    public double BMD { get; init; }
    [JsonPropertyName("BMC")]
    public double BMC { get; init; }
    [JsonPropertyName("Area")]
    public double Area { get; init; }
}

public record BoneDensity
{
    [JsonPropertyName("High")]
    public CalcResult High { get; init; }
    [JsonPropertyName("Median")]
    public CalcResult Median { get; init; }
    [JsonPropertyName("Low")]
    public CalcResult Low { get; init; }
}

public record TissuePercent
{
    [JsonPropertyName("Fat")]
    public double Fat { get; init; }
    [JsonPropertyName("Muscle")]
    public double Muscle { get; init; }
    [JsonPropertyName("Tissue")]
    public double Tissue { get; init; }
    [JsonPropertyName("Normal")]
    public double Normal { get; init; }
}

public record CalibrationResult
{
    [JsonPropertyName("Type")]
    public string Type { get; init; }
    [JsonPropertyName("ID")]
    public string ID { get; init; }
    [JsonPropertyName("BoneDensity")]
    public BoneDensity BoneDensity { get; init; }
    [JsonPropertyName("TissuePercentage")]
    public TissuePercent TissuePercentage { get; init; }
}

public record CalibrationQaProgress : IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind { get; init; } = QaKindTypes.Calibration.ToString();
    public int Total { get; init; }
    public int HighBmdProgress { get; init; }
    public int MidBmdProgress { get; init; }
    public int LowBmdProgress { get; init; }
    public int TsuMusProgress { get; init; }  // 组织肌肉比
    public int TsuProgress { get; init; }  // 组织
    public int TsuFatProgress { get; init; }  // 组织脂肪比
    public int TrendProgress { get; init; } // 趋势分析
    public CalibrationResult? CalibrationResult { get; init; }
}

public class CalibrationQualityAssurance(IScanFlow scanControlService, ScanReqCreator scanReqCreator, 
    FullBodyDeviceControl fullBodyDeviceControl, IServiceScopeFactory serviceScopeFactory, IReconFlow reconService, 
    IConfiguration config, LRUCache<Guid, BmdAndCompositionImage> imageCache, LRUCache<Guid, ImageMask> maskCache) : IQaOperation
{
    private readonly CancellationTokenSource _tokenSource = new();
    private readonly Guid _qaScanId = Guid.NewGuid();
    private readonly Guid _qaReconId = Guid.NewGuid();
    // private readonly Guid _tableScanId = Guid.NewGuid();

    private readonly ILogger<CalibrationQualityAssurance> _logger = serviceScopeFactory.CreateScope().ServiceProvider
        .GetService<ILogger<CalibrationQualityAssurance>>()!;
    public IObservable<IQaProgress> DoQa(Guid qaId)
    {
        using (var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>())
        {
            db.QualityAssurance.QualityAssurances.Update(v => new QualityAssuranceSchema.QualityAssurance
            {
                Id = v.Id,
                State = QaKindTypes.Calibration.ToString(),
                StartDate = v.StartDate
            });
        }
        
        var timer = Observable
            .Interval(TimeSpan.FromMilliseconds(2000))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new CalibrationQaProgress
            {
                QaId = qaId,
                Total = v,
                HighBmdProgress = 0,
                MidBmdProgress = 0,
                LowBmdProgress = 0,
                TsuMusProgress = 0,
                TsuProgress = 0,
                TsuFatProgress = 0,
                TrendProgress = 0
            });

        var cali = Observable.FromAsync(async () => await Calibration(qaId))
            .Select(v =>
            {
                return new CalibrationQaProgress
                {
                    QaId = qaId,
                    Total = 100,
                    HighBmdProgress = 100,
                    MidBmdProgress = 100,
                    LowBmdProgress = 100,
                    TsuMusProgress = 100,
                    TsuProgress = 100,
                    TsuFatProgress = 100,
                    TrendProgress = 100,
                    CalibrationResult = v.Item1
                };
            }).PublishLast().RefCount();

        return timer.TakeUntil(cali).Concat(cali).Publish().RefCount();
    }

    public async Task StopQa(Guid qaId)
    {
        Console.WriteLine("stop QA at calibration step, will stop scan...");
        await _tokenSource.CancelAsync();
        await fullBodyDeviceControl.SetLaserPower(false);
        await scanControlService.StopCurrentScan(_qaScanId);
        Console.WriteLine("calibration QA canceled");
    }

    private async Task<(CalibrationResult, ImageMask)> Calibration(Guid qaId)
    {
        _logger.LogInformation("calibration process start...");
        await using var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
        // turn off laser
        await fullBodyDeviceControl.SetLaserPower(false);
        
        _logger.LogInformation("get table data begin");
        // get table data first, there are 4 group table data, we need to get them all
        var tableScanConfigs = new TableScanConfig[]
        {
            // first one must be 1.25mA 50mm/s, can not change!
            new TableScanConfig
            {
                CurrentAndSpeed = TableDataScanCurrentAndSpeed.Current1_25Speed50,
                Current = 1.25,
                Speed = 50
            },
            new TableScanConfig
            {
                CurrentAndSpeed = TableDataScanCurrentAndSpeed.Current1_25Speed150,
                Current = 1.25,
                Speed = 150
            },
            new TableScanConfig
            {
                CurrentAndSpeed = TableDataScanCurrentAndSpeed.Current0_625Speed50,
                Current = 0.625,
                Speed = 50
            },
            new TableScanConfig
            {
                CurrentAndSpeed = TableDataScanCurrentAndSpeed.Current0_625Speed150,
                Current = 0.625,
                Speed = 150
            }
        };
        for (int i = 0; i < tableScanConfigs.Length; i++)
        {
            var tableScanId = Guid.NewGuid();
            var tableData = await GetOneTableCaliData(tableScanId, qaId, tableScanConfigs[i]);
            if (tableData.Length == 0)
            {
                throw new Exception($"table data size can not be 0, calc table data [{i + 1}] failed");
            }

            switch (tableScanConfigs[i].CurrentAndSpeed)
            {
                // insert table data to db, what is table data? It is used by recon program as an input.
                case TableDataScanCurrentAndSpeed.Current1_25Speed50:
                    await db.QualityAssurance.QaTableScanResults.InsertAsync(() => new QualityAssuranceSchema.QaTableScanResult
                    {
                        Id = qaId,
                        EndDate = DateTimeOffset.Now,
                        DataBinCurrent125Speed50 = tableData
                    });
                    break;
                case TableDataScanCurrentAndSpeed.Current1_25Speed150:
                    await db.QualityAssurance.QaTableScanResults.Where(q => q.Id == qaId)
                        .Set(q => q.DataBinCurrent125Speed150, tableData).UpdateAsync();
                    break;
                case TableDataScanCurrentAndSpeed.Current0_625Speed50:
                    await db.QualityAssurance.QaTableScanResults.Where(q => q.Id == qaId)
                        .Set(q => q.DataBinCurrent0625Speed50, tableData).UpdateAsync();
                    break;
                case TableDataScanCurrentAndSpeed.Current0_625Speed150:
                    await db.QualityAssurance.QaTableScanResults.Where(q => q.Id == qaId)
                        .Set(q => q.DataBinCurrent0625Speed150, tableData).UpdateAsync();
                    break;
                default:
                    throw new ArgumentOutOfRangeException("QA table scan config out of range");
            }

            // write latest table data to disk at the same path, then recon program just using it, instead of always querying
            await WriteBytes(tableData, Utils.LatestQaTableDataPath(tableScanConfigs[i].CurrentAndSpeed));
        }
        _logger.LogInformation("get table data success");
        
        _logger.LogInformation("start scan QA model");
        // start a scan and do recon
        // why add 40 here? to make model in the center, but I don't known why add this, but it works
        var scanReq = await GetScanReq(_qaScanId, ConstVars.QaScanLength, ConstVars.QaScanWidth,
            new Position(ConstVars.QaPosX, ConstVars.QaPosY + 40));
        // connect scan with QA in DB
        await db.QualityAssurance.QaScans.InsertAsync(() => new QualityAssuranceSchema.QaScan
        {
            Id = qaId,
            ScanId = _qaScanId
        });
        
        // start QA scan
        await scanControlService.StartScan(_qaScanId, _qaReconId, scanReq, _tokenSource.Token);

        var (_, image) = await reconService.BmdImageStream().Take(1).ToTask(_tokenSource.Token);
        _logger.LogInformation("QA model scan done");
        
        _logger.LogInformation("Start QA model analysis");
        // do QA analysis
        var workDir = _createQaWorkDir(qaId);
        var paramResultPath = _generateNewResultPath(workDir, "qa-result.json");
        var maskResultPath = _generateNewResultPath(workDir, "qa-mask");
        var configPath = _generateNewConfigPath(workDir, "qa-config.json");

        var execResult = await CalcQaParam(image, qaId, ConstVars.QaScanLength, ConstVars.QaScanWidth, configPath, paramResultPath, maskResultPath);
        if (!execResult.IsSucceed())
        {
            throw new Exception($"QA calc error: {execResult.OutputMessage}");
        }

        var qaParamResult = await _readResultJson<CalibrationResult>(paramResultPath);
        var maskData = await _readResultBinShort(maskResultPath);
        var maskResult = new ImageMask
        {
            MaskId = Guid.NewGuid(),
            Width = image.BmdImage.ImageMeta.Shape.X,
            Height = image.BmdImage.ImageMeta.Shape.Z,
            Data = maskData
        };
        
        // upload image mask
        var maskId = maskResult.MaskId;
        var maskImage = new ImageSchema.Image
        {
            Id = maskId,
            DataType = image.BmdImage.ImageMeta.Image.DataType
        };
        var imageId = image.BmdImage.ImageMeta.Image.Id;
        var maskAffine = image.BmdImage.ImageMeta.Affine with { Id = maskId };
        var maskShape = image.BmdImage.ImageMeta.Shape with { Id = maskId };
        var storePath = config
            .GetSection("Storage")
            .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
        var storeDir = new DirectoryInfo(storePath);
        var localStorage = new LocalStorage.LocalStorage(
            new(
                dB: db,
                storageDirectory: storeDir
            ));
        var hs = MemoryMarshal.Cast<short, byte>(maskData.AsSpan()).ToArray();
        await localStorage.SubTodayDateDirectory().SubDirectory("image").Storage.Image.Save.SaveImageAsync(new(
            imageMeta: new IStorage.Image.ImageMeta(maskImage, maskAffine, maskShape, null),
            imageBlobParameters: new(
                dataStream: new MemoryStream(hs),
                blob: new(
                    id: maskId,
                    blobType: BlobType.HQLImage,
                    description: "ImageMask")
            )
        ), new CancellationToken());
        
        // connect mask image to bmd image
        await db.Image.ImageMasks.InsertOrUpdateAsync(() => new ImageSchema.ImageMask
        {
            MaskId = maskId,
            ImageId = imageId
        }, prev => new ImageSchema.ImageMask
        {
            MaskId = maskId,
            ImageId = imageId
        });
        
        // insert cali result
        await db.QualityAssurance.Results.InsertAsync(() => new QualityAssuranceSchema.Result
        {
            Id = qaId,
            EndDate = DateTimeOffset.Now,
            Result_ = JsonConvert.SerializeObject(qaParamResult)
        });
        
        // add result to cache so ModelQA step can get data directly
        imageCache.Set(qaId, image);
        maskCache.Set(qaId, new ImageMask
        {
            MaskId = maskId,
            Width = maskShape.X,
            Height = maskShape.Z,
            Data = maskData
        });
        
        // todo: enable keypad
        
        return (qaParamResult, maskResult);
    }
    
    

    private async Task<ProcessExitResult> CalcQaParam(BmdAndCompositionImage image, Guid qaId, double length, double width,
        string configPath, string paramResultPath, string maskResultPath)
    {
        var bmdInputPath = await WriteImageData(image.BmdImage); // 骨密度图
        var compositionInputPath = await WriteImageData(image.CompositionImage); // 身体成分图

        var config = GetCaliConfig(qaId, image, bmdInputPath, compositionInputPath,
            paramResultPath, maskResultPath, length, width);
        
        // write config to file
        await using (var stream = File.Open(configPath, FileMode.Create))
        {
            await using (var sw = new StreamWriter(stream))
            {
                await using (var writer = new JsonTextWriter(sw))
                {
                    var serializer = new JsonSerializer();
                    serializer.Serialize(writer, config);
                    await writer.FlushAsync();
                }
            }
        }

        await Task.Delay(10);

        // create process args
        var args = $"calc-qa {configPath}";
        var processPath = RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "bmd-ays.exe" : "bmd-ays";
        return await _startAndWaitProcessExit(processPath, args);
    }

    private CalibrationConfig GetCaliConfig(Guid qaId, BmdAndCompositionImage image, string bmdInputImgPath, string tsuInputImage, 
        string paramPath, string maskPath, double length, double width)
    {
        return new CalibrationConfig
        {
            QAScan = new QaScan
            {
                ID = qaId,
                Type = ScanType.QAPhantom.ToString(),
                Length = length,
                Width = width
            },
            ImageBMD = new ImageConfig
            {
                ID = image.BmdImage.ImageMeta.Image.Id,
                Type = image.BmdImage.ImageMeta.Image.DataType,
                Shape = new Shape
                {
                    X = image.BmdImage.ImageMeta.Shape.X,
                    Y = image.BmdImage.ImageMeta.Shape.Z
                },
                Path = bmdInputImgPath
            },
            ImageTSU = new ImageConfig
            {
                ID = image.CompositionImage.ImageMeta.Image.Id,
                Type = image.BmdImage.ImageMeta.Image.DataType,
                Shape = new Shape
                {
                    X = image.CompositionImage.ImageMeta.Shape.X,
                    Y = image.CompositionImage.ImageMeta.Shape.Z
                },
                Path = tsuInputImage
            },
            Result = new ResultConfig
            {
                ParamPath = paramPath,
                MaskPath = maskPath
            }
        };
    }
    
    private static string GetQaWorkPath(Guid aysId)
    {
        return  Path.Join(Path.GetTempPath(), $"QA-{aysId.ToString()}");
    }

    private string _createQaWorkDir(Guid aysId)
    {
        var dirPath = GetQaWorkPath(aysId);
        if (!Directory.Exists(dirPath))
        {
            Directory.CreateDirectory(dirPath);
        }
        return dirPath;
    }

    private async Task<StartScanReq> GetScanReq(Guid scanId, double length, double width, Position? startPos = null)
    {
        const int voltage = 80;
        const double current = 1.25;
        await using var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
        // insert scan info into db
        await db.Scan.Scans.InsertAsync(() => new ScanSchema.Scan
        {
            Id = scanId,
            Name = "QA模体校准",
            Description = "QA日常校准扫描",
            ScanType = ScanType.QAPhantom.ToString(),
            ScanLengthMm = length,
            ScanWidthMm = width,
            FinalScanModeId = null,
            TableStartPosition = 0,
            ArmStartPosition = 0
        });
        var status = await fullBodyDeviceControl.GetDeviceStatus(new CancellationToken());
        startPos ??= new Position(status.Arm.TablePosition, status.Table.TablePosition + length / 2);
        var rowScanPositions = scanReqCreator.GeneratePositionsForQa(startPos, scanId, ScanType.QAPhantom,
            length,
            width, 50, 100);
        // var rowScanPositions = new List<RowScanPosition>(1);
        // rowScanPositions.Add(new RowScanPosition
        // {
        //     XStartPos = startPos.X,
        //     XEndPos = startPos.X + 200,
        //     XSpeed = 50,
        //     YPos = startPos.Y,
        //     YSpeed = 100
        // });
        
        return new StartScanReq
        {
            ScanId = scanId.ToString(),
            RowScanPositions = { rowScanPositions },
            TubeVoltage = voltage,
            TubeCurrent = current,
            ScanLength = length,
            ScanWidth = width,
            ScanType = ScanType.QAPhantom.ToString(),
            DetectorSumTime = 4,
        };
    }

    private async Task<byte[]> GetOneTableCaliData(Guid scanId, Guid qaId, TableScanConfig scanConfig)
    {
        var req = await GetTableScanReq(scanId, scanConfig);
        // connect scan to qa-table-scan
        // await using (var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>())
        // {
        //     await db.QualityAssurance.QaTableScans.InsertAsync(() => new QualityAssuranceSchema.QaTableScan
        //     {
        //         Id = qaId,
        //         ScanId = scanId
        //     });
        // }
        
        // start QA table scan
        var reconId = Guid.NewGuid();
        await scanControlService.StartScan(scanId, reconId, req, _tokenSource.Token);
        // also call recon, but do not care its recon result, only the raw data it saved.
        await reconService.BmdImageStream().Take(1).ToTask(_tokenSource.Token);

        var rawDataPath = Recon.Utils.GenerateReconRawDataPath(reconId);
        var workDir = _createQaWorkDir(qaId);
        var tableDataResultPath = _generateNewResultPath(workDir, "table-data.s");
        var configPath = _generateNewConfigPath(workDir, "table-config.json");

        var processResult = await CalcTableData(rawDataPath, configPath, tableDataResultPath);
        if (!processResult.IsSucceed())
        {
            throw new Exception($"QA Table data calc error: {processResult.OutputMessage}");
        }
        
        // read result table data
        return await _readResultBinBytes(tableDataResultPath);
    }

    private async Task<ProcessExitResult> CalcTableData(string rawDataPath, string configPath, string resultPath)
    {
        var tableConfig = new TableDataConfig
        {
            RawData = new TableRawInput
            {
                DataPath = rawDataPath
            },
            Result = new TableRawOutput
            {
                TableDataPath = resultPath
            }
        };
        
        // write config to file
        await using (var stream = File.Open(configPath, FileMode.Create))
        {
            await using (var sw = new StreamWriter(stream))
            {
                await using (var writer = new JsonTextWriter(sw))
                {
                    var serializer = new JsonSerializer();
                    serializer.Serialize(writer, tableConfig);
                    await writer.FlushAsync();
                }
            }
        }
        await Task.Delay(10);

        var args = $"table-data {configPath}";
        var processPath = Recon.Utils.ReconProgramPath();
        return await _startAndWaitProcessExit(processPath, args);
    }

    // 床板数据的扫描，在重建之前做
    private async Task<StartScanReq> GetTableScanReq(Guid scanId, TableScanConfig scanConfig)
    {
        const int voltage = 80;
        var current = scanConfig.Current;
        await using var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
        
        var startPos = new Position(ConstVars.TableDataPosX, ConstVars.TableDataPosY);
        var rowScanPositions = scanReqCreator.GeneratePositionsForQa(startPos, scanId, ScanType.QAPhantom,
            ConstVars.TableDataScanLength,
            ConstVars.TableDataScanWidth, scanConfig.Speed, 100);
        
        // insert scan info into db
        await db.Scan.Scans.InsertAsync(() => new ScanSchema.Scan
        {
            Id = scanId,
            Name = "QA病床数据扫描",
            Description = "QA病床数据",
            ScanType = ScanType.QAPhantom.ToString(),
            ScanLengthMm = ConstVars.TableDataScanLength,
            ScanWidthMm = ConstVars.TableDataScanWidth,
            FinalScanModeId = null,
            TableStartPosition = (float)rowScanPositions[0].XStartPos,
            ArmStartPosition = (float)rowScanPositions[0].YPos
        });

        
        return new StartScanReq
        {
            ScanId = scanId.ToString(),
            RowScanPositions = { rowScanPositions },
            TubeVoltage = voltage,
            TubeCurrent = current,
            ScanLength = ConstVars.TableDataScanLength,
            ScanWidth = ConstVars.TableDataScanWidth,
            ScanType = ScanType.QAPhantom.ToString(),
            DetectorSumTime = 4,
        };
    }
    
    private async Task<short[]> _readResultBinShort(string binPath)
    {
        await using var stream = File.OpenRead(binPath);
        using var outStream = new MemoryStream();
        await stream.CopyToAsync(outStream);
        outStream.Position = 0;
        var x = new ReadOnlyMemory<byte>(outStream.ToArray());
        return MemoryMarshal.Cast<byte, short>(x.Span).ToArray();
    }

    private async Task<byte[]> _readResultBinBytes(string binPath)
    {
        await using var stream = File.OpenRead(binPath);
        using var outStream = new MemoryStream();
        await stream.CopyToAsync(outStream);
        return outStream.ToArray();
    }

    private async Task<T> _readResultJson<T>(string resultPath)
    {
        await using var stream = File.OpenRead(resultPath);
        var dec = new JsonSerializer();
        using var sr = new StreamReader(stream);
        await using var reader = new JsonTextReader(sr);
        var r = dec.Deserialize<T>(reader);
        if (r is null)
        {
            throw new Exception("deserialize ays result json error");
        }
        return r;
    }

    private async Task<ProcessExitResult> _startAndWaitProcessExit(string processPath, string args)
    {
        var workDir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
        var process = new ProcessStartInfo(processPath)
        {
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            WorkingDirectory = workDir,
            Arguments = args
        };
        var p = Process.Start(process);
        var errMsg = await p.StandardOutput.ReadToEndAsync();
        var x = await p.StandardError.ReadToEndAsync();
        errMsg += x;
        await p.WaitForExitAsync();
        return new ProcessExitResult
        {
            Code = p.ExitCode,
            OutputMessage = errMsg
        };
    }
    
    private async Task<string> WriteImageData(ReconImage image)
    {
        var dirPath = Path.Join(Path.GetTempPath(), "bmd-image");
        if (!Directory.Exists(dirPath))
        {
            Directory.CreateDirectory(dirPath);
        }
        var path = Path.Join(dirPath, image.ImageMeta.Image.Id.ToString());
        if (File.Exists(path)) return path;
        await using var f = File.OpenWrite(path);
        var x = new ReadOnlyMemory<float>(image.ImageData);
        await f.WriteAsync(x.AsBytes());

        return path;
    }

    private async Task WriteBytes(byte[] data, string path)
    {
        await using var f = File.OpenWrite(path);
        await f.WriteAsync(data);
    }
    
    private string _generateNewConfigPath(string aysWorkDir, string fileName)
    {
        return Path.Join(aysWorkDir, $"{fileName}");
    }

    private string _generateNewResultPath(string aysWorkDir, string fileName)
    {
        return Path.Join(aysWorkDir, $"{fileName}");
    }
}