namespace BMD.Analysis.AnalysisType;

public interface IBiFemurReq { }

public record BiFemurRoiReq : MaskAndRoiAnalysisRequest, IBiFemurReq
{
    public BiFemurRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record BiFemurParamReq : BmdParamsAnalysisRequest
{
    public BiFemurParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record BiFemurFullReq : FullAnalysisRequest
{
    public BiFemurFullReq(FullAnalysisRequest parent) : base(parent) { }
}

public record BiFemurAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.BiFemur;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
}

public record BiFemurRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.BiFemur;
    public Guid RoiId { get; init; }
}

/// <summary>
/// 双侧股骨
/// </summary>
public class BiFemurAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<BiFemurAnalysis> _logger;

    public BiFemurAnalysis(IServiceProvider provider)
    {
        _analyzer = provider.GetRequiredService<AnalysisCmdRunner>();
        _logger = provider.GetRequiredService<ILogger<BiFemurAnalysis>>();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<BiFemurRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<BiFemurParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}