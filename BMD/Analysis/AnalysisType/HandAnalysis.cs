namespace BMD.Analysis.AnalysisType;

public record HandRoiReq : MaskAndRoiAnalysisRequest
{
    public HandRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record HandParamReq : BmdParamsAnalysisRequest
{
    public HandParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record HandFullReq : FullAnalysisRequest
{
    public HandFullReq(FullAnalysisRequest parent) : base(parent) { }
}

public record HandBoneDensity
{
    public BoneDensityValue All { get; init; }
}

public record HandAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.Hand;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
    public HandBoneDensity BoneDensity { get; init; }
    public Infor Infor { get; init; }
}

public record HandRoi : IImageRoi
{
    public new string Kind { get; init; } = "hand-roi";
    public Guid RoiId { get; init; }
    public Point[] All { get; init; }
}

/// <summary>
/// 手臂
/// </summary>
public class HandAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<HandAnalysis> _logger;

    public HandAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<HandAnalysis>>();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<HandRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<HandParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}