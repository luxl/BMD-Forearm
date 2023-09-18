using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using BMD.Recon;
using CommunityToolkit.HighPerformance;
using DataModel;
using LinqToDB;
using Newtonsoft.Json;

namespace BMD.Analysis;

public record ProcessExitResult
{
    public int Code { get; init; }
    public string? OutputMessage { get; init; }

    public bool IsSucceed()
    {
        return Code == 0;
    }
}

public record AysPatientInfo
{
    public string Sex { get; init; }
    public double Age { get; init; }
    public double Weight { get; init; }
    public double Height { get; init; }
    public string Race { get; init; }
    public string Country { get => "CHINA_SFLB"; }
}

public record AysScanInfo
{
    public string ScanId { get; init; }
    public string Type { get; init; }
    public double ScanLength { get; init; }
    public double ScanWidth { get; init; }
}

public record ImageShape(int X, int Y);

public record AysImage(string ImageId, string ImagePath, string Type, ImageShape Shape);

public record AysMask(string MaskId, string MaskPath);

public record RoiResult
{
    public string RoiPath;
    public string? MaskPath = null;
}

public record RoiCalcConfig
{
    public AysPatientInfo Patient { get; init; }

    public AysScanInfo Scan { get; init; }

    public AysImage ImageBMD { get; init; }
    public AysImage ImageTSU { get; init; }

    public IImageRoi? Roi;

    public RoiResult Result { get; init; }
}

public record ParamResult
{
    public string ParamPath { get; init; }
}
public record ParamsCalcConfig
{
    public Guid AnalysisId { get; init; }
    public AysPatientInfo Patient { get; init; }

    public AysScanInfo Scan { get; init; }

    public AysImage ImageBMD { get; init; }
    public AysImage ImageTSU { get; init; }

    public IImageRoi? Roi;

    public AysMask MaskPath { get; init; }

    public ParamResult Result { get; init; }
}

public class AnalysisCmdRunner
{
    private readonly IServiceProvider _serviceProvider;
    private readonly string _workRootDir = Path.GetTempPath();
    private readonly Dictionary<Guid, AysPatientInfo> _patientCache = new(); // key is patientId
    private readonly Dictionary<Guid, AysScanInfo> _scanCache = new(); // key is scanId
    
    public AnalysisCmdRunner(IServiceProvider serviceProvider)
    {
        _serviceProvider = serviceProvider;
    }

    public async Task<ImageMaskAndRoi> CalcImageMaskAndRoi(BmdAndCompositionImage image, IImageRoi? preRoi, Guid patientId, 
        Guid studyId, Guid scanId, Guid aysId)
    {
        var workDir = _createAysWorkDir(aysId);
        var bmdInputPath = await WriteImageData(image.BmdImage); // 骨密度图
        var compositionInputPath = await WriteImageData(image.CompositionImage); // 身体成分图
        var configPath = _generateNewConfigPath(workDir, "roi-config.json");
        var roiResultPath = _generateNewResultPath(workDir, "roi-out.json");
        var maskResultPath = _generateNewResultPath(workDir, "mask-out.bin");

        var config = await _getRoiCalcConfig(image, patientId, studyId, scanId, preRoi, bmdInputPath, compositionInputPath, roiResultPath, maskResultPath);
        var execResult = await _doRoiCalc(config, configPath);
        if (!execResult.IsSucceed())
        {
            throw new Exception($"roi calc error: {execResult.OutputMessage}");
        }

        var roiResult = await _readResultJson<IImageRoi>(roiResultPath);
        var maskData = await _readResultBin(maskResultPath);
        var maskResult = new ImageMask
        {
            MaskId = Guid.NewGuid(),
            Width = image.BmdImage.ImageMeta.Shape.X,
            Height = image.BmdImage.ImageMeta.Shape.Z,
            Data = maskData
        };
        return new ImageMaskAndRoi
        {
            ImageMask = maskResult,
            ImageRoi = roiResult
        };
    }
    
    public async Task<IAnalysisResult> CalcParams(BmdAndCompositionImage image, IImageRoi preRoi, ImageMask mask, Guid patientId, Guid studyId, 
        Guid scanId, Guid aysId)
    {
        var workDir = _createAysWorkDir(aysId);
        var bmdInputPath = await WriteImageData(image.BmdImage); // 骨密度图
        var compositionInputPath = await WriteImageData(image.CompositionImage); // 身体成分图
        var maskInputPath = await WriteImageMaskData(mask, workDir);
        var configPath = _generateNewConfigPath(workDir, "param-config.json");
        var paramResultPath = _generateNewResultPath(workDir, "param-result.json");

        var config = await _getParamCalcConfig(image, patientId, studyId, scanId, aysId, preRoi, bmdInputPath,
            compositionInputPath, maskInputPath, paramResultPath);
        var execResult = await _doParamCalc(config, configPath);
        if (!execResult.IsSucceed())
        {
            throw new Exception($"param calc error: {execResult.OutputMessage}");
        }

        var roiResult = await _readResultJson<IAnalysisResult>(paramResultPath);

        return roiResult;
    }

    private async Task<short[]> _readResultBin(string binPath)
    {
        var stream = File.OpenRead(binPath);
        var outStream = new MemoryStream();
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

    private async Task<ProcessExitResult> _startAndWaitProcessExit( string processPath, string args)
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

        await p.WaitForExitAsync();
        return new ProcessExitResult
        {
            Code = p.ExitCode,
            OutputMessage = errMsg
        };
    }
    
    private async Task<ProcessExitResult> _doRoiCalc(RoiCalcConfig config, string configPath)
    {
        // write config to file
        await using (var stream = File.Open(configPath, FileMode.OpenOrCreate))
        {
            await using var sw = new StreamWriter(stream);
            await using var writer = new JsonTextWriter(sw);
            var serializer = new JsonSerializer();
            serializer.Serialize(writer, config);
            await writer.FlushAsync();
        }
        
        // create process args
        var args = $"calc-roi {configPath}";
        var processPath = RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "bmd-ays.exe" : "bmd-ays";
        return await _startAndWaitProcessExit(processPath, args);
    }

    private async Task<ProcessExitResult> _doParamCalc(ParamsCalcConfig config, string configPath)
    {
        // write config to file
        await using (var stream = File.Open(configPath, FileMode.OpenOrCreate))
        {
            await using var sw = new StreamWriter(stream);
            await using var writer = new JsonTextWriter(sw);
            var serializer = new JsonSerializer();
            serializer.Serialize(writer, config);
        }
        
        // create process args
        var args = $"calc-param {configPath}";
        var processPath = RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "bmd-ays.exe" : "bmd-ays";
        return await _startAndWaitProcessExit(processPath, args);
    }

    private AysImage _getAysImage(ReconImage image, string path)
    {
        return new AysImage(image.ImageMeta.Image.Id.ToString(), path, image.ImageMeta.Image.DataType,
            new ImageShape(image.ImageMeta.Shape.X, image.ImageMeta.Shape.Z));
    }
    private async Task<RoiCalcConfig> _getRoiCalcConfig(BmdAndCompositionImage images, Guid patientId, Guid studyId, Guid scanId, IImageRoi? preRoi, 
        string imageInputPath, string compositionInputPath, string roiResultPath, string? maskResultPath)
    {
        var (patient, scanInfo) = await _getPatientScanInfo(patientId, studyId, scanId);
        return new RoiCalcConfig
        {
            Patient = patient,
            Scan = scanInfo,
            ImageBMD = _getAysImage(images.BmdImage, imageInputPath),
            ImageTSU = _getAysImage(images.CompositionImage, compositionInputPath),
            Roi = preRoi,
            Result = new RoiResult
            {
                RoiPath = roiResultPath,
                MaskPath = maskResultPath
            }
        };
    }

    private async Task<ParamsCalcConfig> _getParamCalcConfig(BmdAndCompositionImage images, Guid patientId, Guid studyId, Guid scanId, Guid analysisId, IImageRoi? preRoi,
        string imageInputPath, string compositionInputPath, string maskInputPath, string paramResultPath)
    {
        var (patient, scanInfo) = await _getPatientScanInfo(patientId, studyId, scanId);
        return new ParamsCalcConfig
        {
            AnalysisId = analysisId,
            Patient = patient,
            Scan = scanInfo,
            ImageBMD = _getAysImage(images.BmdImage, imageInputPath),
            ImageTSU = _getAysImage(images.CompositionImage, compositionInputPath),
            Roi = preRoi,
            MaskPath = new AysMask(Guid.Empty.ToString(), maskInputPath),
            Result = new ParamResult
            {
                ParamPath = paramResultPath
            }
        };
    }

    private async Task<(AysPatientInfo, AysScanInfo)> _getPatientScanInfo(Guid patientId, Guid studyId, Guid scanId)
    {
        // try get from cache first
        if (_patientCache.TryGetValue(patientId, out var patientInfo) && _scanCache.TryGetValue(scanId, out var scanInfo))
        {
            return (patientInfo, scanInfo);
        }
        
        // query database if not found
        using var scope = _serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BmdDb>();

        var patient = await db.Patient.Patients.SingleAsync(p => p.Id == patientId);
        var study = await db.Study.Studies.SingleAsync(s => s.Id == studyId);
        var scan = await db.Scan.Scans.SingleAsync(s => s.Id == scanId);
        
        var age = _getPatientAge(patient.Birthday.DateTime, study.CreatedAt.DateTime);
        patientInfo = new AysPatientInfo
        {
            Sex = study.PatientSex,
            Age = age,
            Weight = study.PatientWeight,
            Height = study.PatientHigh,
            Race = patient.Race
        };
        _patientCache.TryAdd(patientId, patientInfo);

        scanInfo = new AysScanInfo
        {
            ScanId = scanId.ToString(),
            Type = scan.ScanType,
            ScanLength = scan.ScanLengthMm,
            ScanWidth = scan.ScanWidthMm
        };
        _scanCache.TryAdd(scanId, scanInfo);

        return (patientInfo, scanInfo);
    }

    private double _getPatientAge(DateTime birthday, DateTime currentTime)
    {
        var x = currentTime - birthday;
        var monthes = x.TotalDays / 30;
        return Math.Round(monthes / 12 + 0.05, 1, MidpointRounding.AwayFromZero);
    }

    private async Task<string> WriteImageData(ReconImage image)
    {
        var dirPath = Path.Join(_workRootDir, "bmd-image");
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

    private async Task<string> WriteImageMaskData(ImageMask mask, string aysDir)
    {
        var maskPath = Path.Join(aysDir, $"{mask.MaskId}.mask");
        await using var f = File.Open(maskPath, FileMode.OpenOrCreate);
        var x = new ReadOnlyMemory<short>(mask.Data);
        await f.WriteAsync(x.AsBytes());

        return maskPath;
    }

    private string _createAysWorkDir(Guid aysId)
    {
        var dirPath = Path.Join(_workRootDir, $"{aysId.ToString()}");
        if (!Directory.Exists(dirPath))
        {
            Directory.CreateDirectory(dirPath);
        }
        return dirPath;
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