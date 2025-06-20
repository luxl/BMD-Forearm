using BMD.Analysis.AnalysisType;
using BMD.CommonLib;
using BMD.Recon;
using CommunityToolkit.HighPerformance;
using DataModel;
using HQLCache;
using LinqToDB;
using Newtonsoft.Json;
using System.Collections.Concurrent;
using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text.Json;
using Database.Migrations._0._0._0._0._202503;
using DataModel.Types.Scan;
using JsonSerializer = Newtonsoft.Json.JsonSerializer;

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
    public double? Weight { get; init; }
    public double? Height { get; init; }
    public string Race { get; init; }
    public string Country { get => "CHINA_SFLB"; }
    public required double? ArmLength { get; init; }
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
    public required AysImage ImageLow { get; init; }
    public required AysImage ImageHigh { get; init; }

    public IImageRoi? Roi { get; init; }
    public AysMask? MaskPath { get; init; }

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

    public required AysImage ImageLow { get; init; }
    public required AysImage ImageHigh { get; init; }

    public IImageRoi? Roi;

    public AysMask? MaskPath { get; init; }

    public ParamResult Result { get; init; }
}

public record BmdTCalcConfig
{
    public string Kind { get; init; }
    public string Sex { get; init; }
    public string[] SearchKey { get; init; }
    public double Weight { get; init; }
    public int[] Tvalue { get; init; }
    public string Country => "CHINA_SFLB";
    public string Result { get; init; }
}

public class AnalysisCmdRunner(IServiceProvider serviceProvider, ILogger<AnalysisCmdRunner> logger)
{
    private readonly string _workRootDir = Path.GetTempPath();

    public async Task<ImageMaskAndRoi> CalcImageMaskAndRoi(BmdAndCompositionImage image, IImageRoi? preRoi, ImageMask? mask, Guid patientId,
        Guid studyId, Guid scanId, Guid aysId, bool hasMask = true)
    {
        var workDir = _createAysWorkDir(aysId);
        var bmdInputPath = await WriteImageData(image.BmdImage); // 骨密度图
        var compositionInputPath = await WriteImageData(image.CompositionImage); // 身体成分图

        var lowInputPath = await WriteImageData(image.Low); // 低能图
        var highInputPath = await WriteImageData(image.High); // 高能图

        var maskInputPath = await WriteImageMaskData(mask, workDir);
        var configPath = _generateNewConfigPath(workDir, "roi-config.json");
        var roiResultPath = _generateNewResultPath(workDir, "roi-out.json");
        var maskResultPath = hasMask switch
        {
            true => _generateNewResultPath(workDir, "mask-out.bin"),
            false => null
        };

        var config = await _getRoiCalcConfig(
            image, patientId, studyId, scanId, preRoi, mask, 
            bmdInputPath, compositionInputPath, lowInputPath, highInputPath, roiResultPath, maskInputPath, maskResultPath);
        var execResult = await _doRoiCalc(config, configPath);
        if (!execResult.IsSucceed())
        {
            throw new Exception($"roi calc error: {execResult.OutputMessage}");
        }

        var roiResult = await _readResultJson<IImageRoi>(roiResultPath);
        if (!hasMask)
        {
            return new ImageMaskAndRoi { ImageRoi = roiResult, ImageMask = null };
        }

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

    public async Task<IAnalysisResult> CalcParams(BmdAndCompositionImage image, IImageRoi preRoi, ImageMask? mask, Guid patientId, Guid studyId,
        Guid scanId, Guid aysId)
    {
        var (_, scanInfo) = await _getPatientScanInfo(patientId, studyId, scanId);
        // water model only support roi calc, so use roi calc instead. fuck algorithm-lin
        if (scanInfo.Type == ScanType.WaterModel.ToString())
        {
            var r = await CalcImageMaskAndRoi(image, preRoi, mask, patientId, studyId, scanId, aysId);
            var waterModelRoi = r.ImageRoi as WaterModelRoi;
            return new WaterModelAysResult
            {
                AnalysisId = aysId,
                SpineLines = waterModelRoi!.SpineLines,
                SpineHeight = waterModelRoi.SpineHeight,
                BoneDensity = waterModelRoi.BoneDensity
            };
        }
        
        var workDir = _createAysWorkDir(aysId);
        var bmdInputPath = await WriteImageData(image.BmdImage); // 骨密度图
        var compositionInputPath = await WriteImageData(image.CompositionImage); // 身体成分图
        var bmdLowInputPath = await WriteImageData(image.Low); // 
        var bmdHighInputPath = await WriteImageData(image.High); // 

        var maskInputPath = (mask is not null) switch { true => await WriteImageMaskData(mask, workDir), false => null };
        var configPath = _generateNewConfigPath(workDir, "param-config.json");
        var paramResultPath = _generateNewResultPath(workDir, "param-result.json");

        var config = await _getParamCalcConfig(image, patientId, studyId, scanId, aysId, preRoi, bmdInputPath,
            compositionInputPath, bmdLowInputPath, bmdHighInputPath, maskInputPath, paramResultPath);
        var execResult = await _doParamCalc(config, configPath);
        if (!execResult.IsSucceed())
        {
            throw new Exception($"param calc error: {execResult.OutputMessage}");
        }

        var aysResult = await _readResultJson<IAnalysisResult>(paramResultPath);

        // read bmd-t from cache first, if not found, do the calculation
        // not all scan has bmd-t chart, if no, then skip calc
        var needCalcT = scanInfo.Type switch
        {
            "OrthostaticSpine" or "FullBody" or "LateralSpine" or "LeftFemur" or "RightFemur" or "BiFemur" or "Forearm"
                or "LeftForearm" or "RightForearm" => true,
            _ => false,
        };
        if (!needCalcT)
        {
            return aysResult;
        }

        var needCalcFracture = scanInfo.Type switch
        {
            "Forearm" or "LeftForearm" or "RightForearm" => true,
            _ => false
        };
        if (needCalcFracture)
        {
            try
            {
                var frax = await _calcFraxResult(patientId, studyId, scanId, aysId);
                aysResult = _addFraxResult(frax, aysResult);
            }
            catch (Exception e)
            {
                logger.LogError("Frax calc failed: {M}, will return null, ", e.Message);
            }
        }

        // cache it after calc done for the same patient
        try
        {
            var bmdTResult = await _calcBmdTChartResult(patientId, studyId, scanId, aysId);
            return _addBmdTResult(bmdTResult, aysResult);
        }
        catch (Exception e)
        {
            logger.LogError("BMD-T calc failed: {M}, will return null, ", e.Message);
            return aysResult;
        }
    }

    private IAnalysisResult _addFraxResult(FractureRiskResult result, IAnalysisResult rr)
    {
        return rr switch
        {
            AtypicalFemurFractureAysResult r => r with { FractureRisk = result },
            BiFemurAysResult r => r with { FractureRisk = result },
            ForearmAysResult r => r with { FractureRisk = result },
            FullBodyAysResult r => r with { FractureRisk = result },
            HandAysResult r => r with { FractureRisk = result },
            KidAysResult r => r with { FractureRisk = result },
            LateralSpineAysResult r => r with { FractureRisk = result },
            LeftFemurAysResult r => r with { FractureRisk = result },
            OrthopedicHipAysResult r => r with { FractureRisk = result },
            OrthopedicKneeAysResult r => r with { FractureRisk = result },
            OrthostaticSpineAysResult r => r with { FractureRisk = result },
            RightFemurAysResult r => r with { FractureRisk = result },
            SmallAnimalAysResult r => r with { FractureRisk = result },
            _ => throw new NotImplementedException("unable to add Fracture data to result, unknown result type")
        };
    }

    private IAnalysisResult _addBmdTResult(BmdTChartResult result, IAnalysisResult rr)
    {
        return rr switch
        {
            AtypicalFemurFractureAysResult r => r with { BmdTChartResult = result },
            BiFemurAysResult r => r with { BmdTChartResult = result },
            ForearmAysResult r => r with { BmdTChartResult = result },
            FullBodyAysResult r => r with { BmdTChartResult = result },
            HandAysResult r => r with { BmdTChartResult = result },
            KidAysResult r => r with { BmdTChartResult = result },
            LateralSpineAysResult r => r with { BmdTChartResult = result },
            LeftFemurAysResult r => r with { BmdTChartResult = result },
            OrthopedicHipAysResult r => r with { BmdTChartResult = result },
            OrthopedicKneeAysResult r => r with { BmdTChartResult = result },
            OrthostaticSpineAysResult r => r with { BmdTChartResult = result },
            RightFemurAysResult r => r with { BmdTChartResult = result },
            SmallAnimalAysResult r => r with { BmdTChartResult = result },
            _ => throw new NotImplementedException("unable to add BMD-T data to result, unknown result type")
        };
    }

    private Patient ConvertToPatient(AysPatientInfo patientInfo)
    {
        return new Patient
        {
            Sex = patientInfo.Sex,
            Age = patientInfo.Age,
            Weight = patientInfo.Weight ?? 0.0,
            Height = patientInfo.Height ?? 0.0,
            Race = patientInfo.Race
        };
    }

    private async Task<FractureRiskResult> _calcFraxResult(Guid patientId, Guid studyId, Guid scanId, Guid aysId)
    {
        // todo: 填入值
        var riskFactors = await _getRiskFactorsInfo(studyId) switch
        {
            DbRiskFactorsV1 v1 => new RiskFactors
            {
                PreviousFracture = v1.PreviousFracture,
                ParentFracturedHip = v1.ParentFracturedHip,
                CurrentSmoking = v1.CurrentSmoking,
                ChronicAlcoholism = v1.ChronicAlcoholism,
                Glucocorticoids = v1.Glucocorticoids,
                RheumatoidArthritis = v1.RheumatoidArthritis,
                SecondaryOsteoporosis = v1.SecondaryOsteoporosis,
            },
            _ => throw new NotImplementedException("unknown risk factors type")
        };

        var patientinfo = await _getPatientScanInfo(patientId, studyId, scanId);
        AysPatientInfo patientAys = patientinfo.Item1;
        Patient patient = ConvertToPatient(patientAys);

        var fraxConfig = new FractureAysConfig
        {
            RiskFactors = riskFactors,
            NofIscd = new NOF_ISCD
            {
                InTreatment = false,
                IsFracture = false
            },
            FemoralNeck = null,
            FRAX = "China",
            Patient = patient,
            Result = null
        };
        var result = await new TenYearFractureAnalysis().CalcFractureProbability(fraxConfig);        
        return new FractureRiskResult
        {
            TenYearFractureProbability = result
        };
    }

    private async Task<BmdTChartResult> _calcBmdTChartResult(Guid patientId, Guid studyId, Guid scanId, Guid aysId,
        string[]? searchKey = null, int[]? TValue = null)
    {
        var innerSearchKey = searchKey switch { null => new[] { "Age" }, _ => searchKey };
        var innerTValue = TValue switch { null => Enumerable.Range(-9, 13).ToArray(), _ => TValue };
        var workDir = _createAysWorkDir(aysId);
        var bmdTResultPath = _generateNewResultPath(workDir, "BMD-T.json");
        // get config
        var (patient, scanInfo) = await _getPatientScanInfo(patientId, studyId, scanId);
        var config = new BmdTCalcConfig
        {
            Kind = scanInfo.Type,
            Sex = patient.Sex,
            SearchKey = innerSearchKey,
            Weight = patient.Weight ?? 0,
            Tvalue = innerTValue,
            Result = bmdTResultPath
        };

        // write config file and start calc process
        var configPath = _generateNewConfigPath(workDir, "bmd-t-config.json");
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
        var args = $"calc-t-bmd-chart \"{configPath}\"";// must add \" to avoid space in path
        var processPath = RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "bmd-ays.exe" : "bmd-ays";
        var execResult = await _startAndWaitProcessExit(processPath, args);
        if (!execResult.IsSucceed())
        {
            throw new Exception($"BMD-T calc error: {execResult.OutputMessage}");
        }
        var bmdTResult = await _readResultJson<BmdTChartResult>(bmdTResultPath);
        return bmdTResult;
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

    private async Task<ProcessExitResult> _doRoiCalc(RoiCalcConfig config, string configPath)
    {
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
        var args = $"calc-roi \"{configPath}\"";
        var processPath = RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "bmd-ays.exe" : "bmd-ays";
        return await _startAndWaitProcessExit(processPath, args);
    }

    private async Task<ProcessExitResult> _doParamCalc(ParamsCalcConfig config, string configPath)
    {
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
        var args = $"calc-param \"{configPath}\"";
        var processPath = RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "bmd-ays.exe" : "bmd-ays";
        return await _startAndWaitProcessExit(processPath, args);
    }

    private AysImage _getAysImage(ReconImage image, string path)
    {
        return new AysImage(image.ImageMeta.Image.Id.ToString(), path, image.ImageMeta.Image.DataType,
            new ImageShape(image.ImageMeta.Shape.X, image.ImageMeta.Shape.Z));
    }
    private async Task<RoiCalcConfig> _getRoiCalcConfig(BmdAndCompositionImage images, Guid patientId, Guid studyId, Guid scanId, IImageRoi? preRoi,
        ImageMask? mask, string imageInputPath, string compositionInputPath, string lowPath, string highPath,
        string roiResultPath, string? maskInputPath, string? maskResultPath)
    {
        var (patient, scanInfo) = await _getPatientScanInfo(patientId, studyId, scanId);
        return new RoiCalcConfig
        {
            Patient = patient,
            Scan = scanInfo,
            ImageLow = _getAysImage(images.Low, lowPath),
            ImageHigh = _getAysImage(images.High, highPath),
            ImageBMD = _getAysImage(images.BmdImage, imageInputPath),
            ImageTSU = _getAysImage(images.CompositionImage, compositionInputPath),
            Roi = preRoi,
            MaskPath = mask switch { null => null, _ => new AysMask(mask.MaskId.ToString(), maskInputPath ?? "") },
            Result = new RoiResult
            {
                RoiPath = roiResultPath,
                MaskPath = maskResultPath
            }
        };
    }

    private async Task<ParamsCalcConfig> _getParamCalcConfig(BmdAndCompositionImage images, Guid patientId, Guid studyId, Guid scanId, Guid analysisId, IImageRoi? preRoi,
        string imageInputPath, string compositionInputPath, string bmdLowPath, string bmdHighPath,
        string? maskInputPath, string paramResultPath)
    {
        var (patient, scanInfo) = await _getPatientScanInfo(patientId, studyId, scanId);
        return new ParamsCalcConfig
        {
            AnalysisId = analysisId,
            Patient = patient,
            Scan = scanInfo,
            ImageBMD = _getAysImage(images.BmdImage, imageInputPath),
            ImageTSU = _getAysImage(images.CompositionImage, compositionInputPath),
            ImageLow = _getAysImage(images.Low,bmdLowPath),
            ImageHigh = _getAysImage(images.High,bmdHighPath),
            Roi = preRoi,
            MaskPath = (maskInputPath is null) switch { true => null, false => new AysMask(Guid.Empty.ToString(), maskInputPath) },
            Result = new ParamResult
            {
                ParamPath = paramResultPath
            }
        };
    }

    private async Task<(AysPatientInfo, AysScanInfo)> _getPatientScanInfo(Guid patientId, Guid studyId, Guid scanId)
    {
        // query database if not found
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        
        var study = await db.Study.Studies.SingleAsync(s => s.Id == studyId);
        var scan = await db.Scan.Scans.SingleAsync(s => s.Id == scanId);
        var patient = await db.Patient.Patients.SingleAsync(p => p.Id == study.PatientId);

        var age = _getPatientAge(patient.Birthday.DateTime, study.CreatedAt.DateTime);
        var patientInfo = new AysPatientInfo
        {
            Sex = study.PatientSex,
            Age = age,
            Weight = study.PatientWeight,
            Height = study.PatientHeight,
            Race = patient.Race,
            ArmLength = study.PatientArmLength
        };

        var scanInfo = new AysScanInfo
        {
            ScanId = scanId.ToString(),
            Type = scan.ScanType,
            ScanLength = scan.ScanLengthMm,
            ScanWidth = scan.ScanWidthMm
        };

        return (patientInfo, scanInfo);
    }
    
    private async Task<DbRiskFactors> _getRiskFactorsInfo(Guid studyID)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        
        var query = from study in db.GetTable<StudySchema.Study>()
            join riskFactor in db.GetTable<PatientSchema.RiskFactor>() on study.RiskFactorId equals riskFactor.Id 
            where study.Id == studyID
                select riskFactor.RiskFactors;
        var riskFactorString = await query.SingleAsync();
        var riskFactors = System.Text.Json.JsonSerializer.Deserialize<DbRiskFactors>(riskFactorString, new JsonSerializerOptions(){PropertyNamingPolicy = null} );
        return riskFactors;
    }
    
    private double _getPatientAge(DateTime birthDate, DateTime currentDate)
    {
        // 计算年龄，不满一年的部分按天换算成小数
        // 计算整数年份
        int years = currentDate.Year - birthDate.Year;

        // 调整年份（如果当前日期还未到生日）
        if (currentDate.Month < birthDate.Month || (currentDate.Month == birthDate.Month && currentDate.Day < birthDate.Day))
        {
            years--;
        }

        // 计算不满一年的部分
        DateTime nextBirthday = birthDate.AddYears(years);
        if (nextBirthday > currentDate)
        {
            nextBirthday = nextBirthday.AddYears(-1);
        }

        TimeSpan remainingDays = currentDate - nextBirthday;
        double fractionalYear = remainingDays.TotalDays / 365.0;

        // 返回总年龄
        return years + fractionalYear;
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
        var x = new ReadOnlyMemory<float>(image.ImageData);
        await f.WriteAsync(x.AsBytes());

        return path;
    }

    private async Task<string> WriteImageMaskData(ImageMask? mask, string aysDir)
    {
        if (mask is null)
        {
            return "";
        }
        var maskPath = Path.Join(aysDir, $"{mask.MaskId}.mask");
        await using var f = File.Open(maskPath, FileMode.Create);
        var x = new ReadOnlyMemory<short>(mask.Data);
        await f.WriteAsync(x.AsBytes());

        return maskPath;
    }

    public static string GetAysWorkPath(Guid aysId)
    {
        return  Path.Join(Path.GetTempPath(), $"{aysId.ToString()}");
    }

    private string _createAysWorkDir(Guid aysId)
    {
        var dirPath = GetAysWorkPath(aysId);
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