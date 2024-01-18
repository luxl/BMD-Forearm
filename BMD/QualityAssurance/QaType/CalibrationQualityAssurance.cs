using System.Diagnostics;
using System.Reactive.Linq;
using System.Reactive.Threading.Tasks;
using System.Reflection;
using System.Runtime.InteropServices;
using BMD.Analysis;
using BMD.DeviceControl;
using BMD.Recon;
using BMD.Scan;
using BMDControlClient;
using CommunityToolkit.HighPerformance;
using DataModel;
using DataModel.Types.Scan;
using LinqToDB;
using Newtonsoft.Json;

namespace BMD.QualityAssurance.QaType;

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
    public double BMD { get; init; }
    public double BMC { get; init; }
    public double Area { get; init; }
}

public record BoneDensity
{
    public CalcResult High { get; init; }
    public CalcResult Median { get; init; }
    public CalcResult Low { get; init; }
}

public record TissuePercent
{
    public double Fat { get; init; }
    public double Muscle { get; init; }
    public double Tissue { get; init; }
}

public record CalibrationResult
{
    public string Type { get; init; }
    public string ID { get; init; }
    public BoneDensity BoneDensity { get; init; }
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
    FullBodyDeviceControl fullBodyDeviceControl, IServiceScopeFactory serviceScopeFactory, IReconFlow reconService) : IQaOperation
{
    private readonly CancellationTokenSource _tokenSource = new();
    private readonly Guid _scanId = Guid.NewGuid();
    private readonly Guid _reconId = Guid.NewGuid();
    public IObservable<IQaProgress> DoQa(Guid qaId)
    {
        var timer = Observable
            .Interval(TimeSpan.FromMilliseconds(1500))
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

        return timer.TakeUntil(cali).Concat(cali);
    }

    public async Task StopQa(Guid qaId)
    {
        await _tokenSource.CancelAsync();
        await scanControlService.StopCurrentScan(_scanId);
    }

    private async Task<(CalibrationResult, ImageMask)> Calibration(Guid qaId)
    {
        // start a scan and do recon
        const double length = 200;
        const double width = 80;
        var scanReq = await GetScanReq(_scanId, length, width);
        await scanControlService.StartScan(_scanId, _reconId, scanReq, _tokenSource.Token);
        var (_, image) = await reconService.BmdImageStream().Take(1).ToTask();
        
        var workDir = _createQaWorkDir(qaId);
        var paramResultPath = _generateNewResultPath(workDir, "qa-result.json");
        var maskResultPath = _generateNewResultPath(workDir, "qa-mask");
        var configPath = _generateNewConfigPath(workDir, "qa-config.json");

        var execResult = await CalcQaParam(image, qaId, length, width, configPath, paramResultPath, maskResultPath);
        if (!execResult.IsSucceed())
        {
            throw new Exception($"QA calc error: {execResult.OutputMessage}");
        }

        var qaParamResult = await _readResultJson<CalibrationResult>(paramResultPath);
        var maskData = await _readResultBin(maskResultPath);
        var maskResult = new ImageMask
        {
            MaskId = Guid.NewGuid(),
            Width = image.BmdImage.ImageMeta.Shape.X,
            Height = image.BmdImage.ImageMeta.Shape.Z,
            Data = maskData
        };
        
        // update db
        
        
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
                Type = "<i2",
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
                Type = "<i2",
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

    private async Task<StartScanReq> GetScanReq(Guid scanId, double length, double width)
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
        var startPos = new Position(status.Arm.TablePosition, status.Table.TablePosition);
        var rowScanPositions = scanReqCreator.GenerateRowScanPositions(startPos, scanId, ScanType.QAPhantom,
            length,
            width, 50, 100);
        
        return new StartScanReq
        {
            ScanId = scanId.ToString(),
            RowScanPositions = { rowScanPositions },
            TubeVoltage = voltage,
            TubeCurrent = current,
            ScanLength = length,
            ScanWidth = width,
            ScanType = ScanType.QAPhantom.ToString(),
            DetectorSumTime = 8,
        };
    }
    
    private async Task<short[]> _readResultBin(string binPath)
    {
        await using var stream = File.OpenRead(binPath);
        using var outStream = new MemoryStream();
        await stream.CopyToAsync(outStream);
        outStream.Position = 0;
        var x = new ReadOnlyMemory<byte>(outStream.ToArray());
        return MemoryMarshal.Cast<byte, short>(x.Span).ToArray();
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
        var x = new ReadOnlyMemory<short>(image.ImageData);
        await f.WriteAsync(x.AsBytes());

        return path;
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