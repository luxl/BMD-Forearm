namespace BMD.Analysis.AnalysisType;

public record SmallAnimalRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record SmallAnimalParamReq : BmdParamsAnalysisRequest
{
    
}

public record SmallAnimalFullReq : FullAnalysisRequest
{
    
}

public record SmallAnimalAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.SmallAnimal;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
}

public record SmallAnimalRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.SmallAnimal;
    public Guid RoiId { get; init; }
}

/// <summary>
/// 小动物
/// </summary>
public class SmallAnimalAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<SmallAnimalAnalysis> _logger;

    public SmallAnimalAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<SmallAnimalAnalysis>>();
    }
    
    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<SmallAnimalRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<SmallAnimalParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}