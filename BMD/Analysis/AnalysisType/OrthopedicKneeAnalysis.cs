namespace BMD.Analysis.AnalysisType;

public record OrthopedicKneeRoiReq : MaskAndRoiAnalysisRequest
{
    public OrthopedicKneeRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record OrthopedicKneeParamReq : BmdParamsAnalysisRequest
{
    public OrthopedicKneeParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record OrthopedicKneeFullReq : FullAnalysisRequest
{
    public OrthopedicKneeFullReq(FullAnalysisRequest parent) : base(parent) { }
}

public record OrthopedicKneeBoneDensity
{
    public BoneDensityValue All { get; init; }
}

public record OrthopedicKneeAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.OrthopedicKnee;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
    public OrthopedicKneeBoneDensity BoneDensity { get; init; }
    public Orthopedic Orthopedic { get; init; }
    public Infor Infor { get; init; }
}

public record OrthopedicKneeRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.OrthopedicKnee;
    public Guid RoiId { get; init; }
    public Point[] Rect { get; init; }
}

/// <summary>
/// 矫形膝分析
/// </summary>
public class OrthopedicKneeAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<OrthopedicKneeAnalysis> _logger;

    public OrthopedicKneeAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<OrthopedicKneeAnalysis>>();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<OrthopedicKneeRoiReq>(_analyzer, request, false);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<OrthopedicKneeParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}