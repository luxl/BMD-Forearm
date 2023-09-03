using System.Runtime.InteropServices;
using BMD.Recon;
using CommunityToolkit.HighPerformance;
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

public record RoiCalcConfig
{
    public AysPatientInfo Patient { get; init; }

    public AysScanInfo Scan { get; init; }

    public AysImage Image { get; init; }

    public IImageRoi? Roi;

    public record Result
    {
        public string RoiPath;
        public string? MaskPath = null;
    }
}

public record ParamsCalcConfig
{
    public AysPatientInfo Patient { get; init; }

    public AysScanInfo Scan { get; init; }

    public AysImage Image { get; init; }

    public IImageRoi? Roi;

    public AysMask MaskPath { get; init; }

    public record Result
    {
        public string ParamPath;
    }
}

public class AnalysisCmdRunner
{
    private string _workRootDir = Path.GetTempPath();
    private Dictionary<Guid, AysPatientInfo> _patientCache = new(); // key is scanId
    private Dictionary<Guid, AysScanInfo> _scanCache = new(); // key is scanId
    

    public AnalysisCmdRunner(string? workRootDir)
    {
        if (workRootDir is not null)
        {
            _workRootDir = workRootDir;
        }
    }

    public async Task<ImageMaskAndRoi> CalcImageMaskAndRoi(DoubleEnergyImage image, IImageRoi? preRoi, Guid scanId, Guid aysId)
    {
        var workDir = _createAysWorkDir(aysId);
        var imageInputPath = await WriteImageData(image);
        var configPath = _generateNewConfigPath(workDir, "roi-config.json");
        var roiResultPath = _generateNewResultPath(workDir, "roi-out.json");
        var maskResultPath = _generateNewResultPath(workDir, "mask-out.bin");

        var config = await _getRoiCalcConfig(scanId, preRoi, imageInputPath, roiResultPath, maskResultPath);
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
            Width = image.HighEnergyImage.ImageMeta.Shape.X,
            Height = image.HighEnergyImage.ImageMeta.Shape.Y,
            Data = maskData
        };
        return new ImageMaskAndRoi
        {
            ImageMask = maskResult,
            ImageRoi = roiResult
        };
    }
    
    public async Task<IAnalysisResult> CalcParams(DoubleEnergyImage image, IImageRoi preRoi, ImageMask mask, Guid scanId, Guid aysId)
    {
        var workDir = _createAysWorkDir(aysId);
        var imageInputPath = await WriteImageData(image);
        var maskInputPath = await WriteImageMaskData(mask, workDir);
        var configPath = _generateNewConfigPath(workDir, "param-config.json");
        var paramResultPath = _generateNewResultPath(workDir, "param-result.json");

        var config = await _getParamCalcConfig(scanId, preRoi, imageInputPath, maskInputPath, paramResultPath);
        var execResult = await _doParamCalc(config, configPath);
        if (!execResult.IsSucceed())
        {
            throw new Exception($"roi calc error: {execResult.OutputMessage}");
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
    
    private async Task<ProcessExitResult> _doRoiCalc(RoiCalcConfig config, string configPath)
    {
        throw new NotImplementedException();
    }

    private async Task<ProcessExitResult> _doParamCalc(ParamsCalcConfig config, string configPath)
    {
        throw new NotImplementedException();
    }

    private async Task<RoiCalcConfig> _getRoiCalcConfig(Guid scanId, IImageRoi? preRoi, string imageInputPath, string roiResultPath, string maskResultPath)
    {
        var (patient, scanInfo) = await _getPatientScanInfo(scanId);
        throw new NotImplementedException();
    }

    private async Task<ParamsCalcConfig> _getParamCalcConfig(Guid scanId, IImageRoi? preRoi, string imageInputPath,  string maskInputPath, 
        string paramResultPath)
    {
        var (patient, scanInfo) = await _getPatientScanInfo(scanId);
        throw new NotImplementedException();
    }

    private async Task<(AysPatientInfo, AysScanInfo)> _getPatientScanInfo(Guid scanId)
    {
        // try get from cache first
        
        throw new NotImplementedException();
    }

    private async Task<string> WriteImageData(DoubleEnergyImage image)
    {
        var dirPath = Path.Join(_workRootDir, "/bmd-image");
        if (!Directory.Exists(dirPath))
        {
            Directory.CreateDirectory(dirPath);
        }
        var path = Path.Join(dirPath, image.HighEnergyImage.ImageMeta.Image.Id.ToString());
        if (File.Exists(path)) return path;
        await using var f = File.OpenWrite(path);
        var x = new ReadOnlyMemory<short>(image.HighEnergyImage.ImageData);
        await f.WriteAsync(x.AsBytes());

        return path;
    }

    private async Task<string> WriteImageMaskData(ImageMask mask, string aysDir)
    {
        var maskPath = Path.Join(aysDir, $"/{mask.MaskId}.mask");
        throw new NotImplementedException();
        return maskPath;
    }

    private string _createAysWorkDir(Guid aysId)
    {
        var dirPath = Path.Join(_workRootDir, $"/{aysId.ToString()}");
        if (!Directory.Exists(dirPath))
        {
            Directory.CreateDirectory(dirPath);
        }
        return dirPath;
    }

    private string _generateNewConfigPath(string aysWorkDir, string fileName)
    {
        return Path.Join(aysWorkDir, $"/{fileName}");
    }

    private string _generateNewResultPath(string aysWorkDir, string fileName)
    {
        return Path.Join(aysWorkDir, $"/{fileName}");
    }
}