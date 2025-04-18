namespace BMD.Analysis.AnalysisType;

public record LateralSpineRoiReq : MaskAndRoiAnalysisRequest
{
    public LateralSpineRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record LateralSpineParamReq : BmdParamsAnalysisRequest
{
    public LateralSpineParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record LateralSpineFullReq : FullAnalysisRequest
{
    public LateralSpineFullReq(FullAnalysisRequest parent) : base(parent) { }
}

public record LateralSpineBoneDensity
{
    public BoneDensityValue B1 { get; init; }
    public BoneDensityValue B2 { get; init; }
    public BoneDensityValue B3 { get; init; }
    public BoneDensityValue B4 { get; init; }
    public BoneDensityValue B1B2 { get; init; }
    public BoneDensityValue B1B3 { get; init; }
    public BoneDensityValue B1B4 { get; init; }
    public BoneDensityValue B2B3 { get; init; }
    public BoneDensityValue B2B4 { get; init; }
    public BoneDensityValue B3B4 { get; init; }
}

public record LateralSpineAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.LateralSpine;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
    public LateralSpineBoneDensity BoneDensity { get; init; }
    public Infor Infor { get; init; }
}

public record LateralSpineRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.LateralSpine;
    public Guid RoiId { get; init; }
    public Point[] B1 { get; init; }
    public Point[] B2 { get; init; }
    public Point[] B3 { get; init; }
    public Point[] B4 { get; init; }
}

/// <summary>
/// 侧位脊柱分析
/// </summary>
public class LateralSpineAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<LateralSpineAnalysis> _logger;

    public LateralSpineAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<LateralSpineAnalysis>>();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<LateralSpineRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<LateralSpineParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}