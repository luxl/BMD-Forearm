namespace BMD.Analysis.AnalysisType;

public record KidRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record KidParamReq : BmdParamsAnalysisRequest
{
    
}

public record KidFullReq : FullAnalysisRequest
{
    
}

public record KidAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.Kid;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
}

public record KidRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.Kid;
    public Guid RoiId { get; init; }
}

/// <summary>
/// 儿童
/// </summary>
public class KidAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<KidAnalysis> _logger;

    public KidAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<KidAnalysis>>();
    }
    
    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<KidRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<KidParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}