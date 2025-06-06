using DataModel;
using Newtonsoft.Json;
using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using LinqToDB.Async; 
using LinqToDB;

namespace BMD.Analysis.AnalysisType;

public record RiskFactors
{
    public bool PreviousFracture { get; init; }
    public bool ParentFracturedHip { get; init; }
    public bool CurrentSmoking { get; init; }
    public bool ChronicAlcoholism { get; init; }
    public bool Glucocorticoids { get; init; }
    public bool RheumatoidArthritis { get; init; }
    public bool SecondaryOsteoporosis { get; init; }
}

public record NOF_ISCD
{
    public bool InTreatment { get; init; }
    public bool IsFracture { get; init; }
}

public record FemoralNeck
{
    public double BMD { get; init; }
    public double BMC { get; init; }
    public double Area { get; init; }
    public double Tvalue { get; init; }
    public double Zvalue { get; init; }
}

public record Patient
{
    public string Sex { get; init; }
    public double Age { get; init; }
    public double Weight { get; init; }
    public double Height { get; init; }
    public string Race { get; init; }
    public string Country { get => "CHINA_SFLB"; }  // currently only support china
}

public record FractureAysConfig
{
    public RiskFactors RiskFactors { get; init; }
    [JsonProperty(PropertyName = "NOF_ISCD")]
    [System.Text.Json.Serialization.JsonPropertyName("NOF_ISCD")]
    public NOF_ISCD NofIscd { get; init; }
    public FemoralNeck FemoralNeck { get; init; }
    public string FRAX { get; init; }
    public Patient Patient { get; init; }
    public string? Result { get; init; }
}


//骨质疏松性骨折概率和髋部骨折概率
public record FractureProbability
{
    public double MajorOsteoporotic { get; init; }
    public double HipFracture { get; init; }
}

//十年骨折结果
public record FractureRiskResult
{
    public FractureProbability TenYearFractureProbability { get; init; }
}




public class TenYearFractureAnalysis
{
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

    public async Task<FractureProbability> CalcFractureProbability(FractureAysConfig config)
    {
        var riskOutPath = Path.Join(Path.GetTempPath(), "frac-risk-out.json");
        var configPath = Path.Join(Path.GetTempPath(), "frac-risk-config.json");
        var newConfig = config with { Result = riskOutPath };

        // write config to file
        await using (var stream = File.Open(configPath, FileMode.Create))
        {
            await using var sw = new StreamWriter(stream);
            await using var writer = new JsonTextWriter(sw);
            var serializer = new JsonSerializer();
            serializer.Serialize(writer, newConfig);
            await writer.FlushAsync();
        }

        // create process args
        var args = $"calc-frac-risk {configPath}";
        var processPath = RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "bmd-ays.exe" : "bmd-ays";
        var processResult = await _startAndWaitProcessExit(processPath, args);
        if (!processResult.IsSucceed())
        {
            throw new Exception($"calc fracture risk failed: {processResult.OutputMessage}");
        }

        var risk = await _readResultJson<FractureRiskResult>(riskOutPath);

        return risk.TenYearFractureProbability;
    }
}