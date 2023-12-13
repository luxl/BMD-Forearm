namespace BMD.Analysis.AnalysisType;

public record AtypicalFemurFractureRoiReq : MaskAndRoiAnalysisRequest
{
    public AtypicalFemurFractureRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record AtypicalFemurFractureParamReq : BmdParamsAnalysisRequest
{
    public AtypicalFemurFractureParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record AtypicalFemurFractureFullReq : FullAnalysisRequest
{
    public AtypicalFemurFractureFullReq(FullAnalysisRequest parent) : base(parent) { }
}

public record AtypicalFemurFractureAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.AtypicalFemurFracture;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
}

public record AtypicalFemurFractureRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.AtypicalFemurFracture;
    public Guid RoiId { get; init; }
}

/// <summary>
/// 非典型股骨骨折
/// </summary>
public class AtypicalFemurFractureAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<AtypicalFemurFractureAnalysis> _logger;

    public AtypicalFemurFractureAnalysis(IServiceProvider provider)
    {
        _analyzer = provider.GetRequiredService<AnalysisCmdRunner>();
        _logger = provider.GetRequiredService<ILogger<AtypicalFemurFractureAnalysis>>();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<AtypicalFemurFractureRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<AtypicalFemurFractureParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}