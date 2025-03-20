namespace BMD.Analysis.AnalysisType;

public record OrthostaticSpineRoiReq : MaskAndRoiAnalysisRequest
{
    public OrthostaticSpineRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record OrthostaticSpineParamReq : BmdParamsAnalysisRequest
{
    public OrthostaticSpineParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
    public required string[] IgnoredSpines { get; init; } = [];
}

public record OrthostaticSpineFullReq : FullAnalysisRequest
{
    public OrthostaticSpineFullReq(FullAnalysisRequest parent) : base(parent) { }
    public required string[] IgnoredSpines { get; init; } = [];
}

public record OrthSpinBoneDensity
{
    public BoneDensityValue L1 { get; init; }
    public BoneDensityValue L2 { get; init; }
    public BoneDensityValue L3 { get; init; }
    public BoneDensityValue L4 { get; init; }
    public BoneDensityValue L1L2 { get; init; }
    public BoneDensityValue L1L3 { get; init; }
    public BoneDensityValue L1L4 { get; init; }
    public BoneDensityValue L2L3 { get; init; }
    public BoneDensityValue L2L4 { get; init; }
    public BoneDensityValue L3L4 { get; init; }
}

public record EvaluationValue
{
    public double TissuePerFat { get; init; }
    public double TissuePerLean { get; init; }
    public double? Percentile { get; init; }
}

public record OrthSpinAHA
{
    public EvaluationValue WBEvaluation { get; init; }
    public EvaluationValue OrthostaticSpine { get; init; }
}

/// <summary>
/// 正位脊柱分析结果
/// </summary>
public record OrthostaticSpineAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.OrthostaticSpine;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
    public OrthSpinBoneDensity BoneDensity { get; init; }
    public OrthSpinAHA AHA { get; init; }
    public string[] IgnoredSpines { get; set; } = [];
    public Infor Infor { get; init; }
}

/// <summary>
/// 正位脊柱图像ROI
/// </summary>
public record OrthostaticSpineRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.OrthostaticSpine;
    public Guid RoiId { get; init; }
    public StraightLine[] SpineLines { get; init; } = new StraightLine[5];
}

/// <summary>
/// 正位脊柱分析
/// </summary>
public class OrthostaticSpineAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<OrthostaticSpineAnalysis> _logger;

    public OrthostaticSpineAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<OrthostaticSpineAnalysis>>();
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = (OrthostaticSpineAysResult)await AysRunner.CalcParam<OrthostaticSpineParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");
        result.IgnoredSpines = ((OrthostaticSpineParamReq)request).IgnoredSpines;

        return result;
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<OrthostaticSpineRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }
}