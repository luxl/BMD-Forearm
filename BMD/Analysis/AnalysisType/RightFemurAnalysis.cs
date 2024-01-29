namespace BMD.Analysis.AnalysisType;

public record RightFemurRoiReq : MaskAndRoiAnalysisRequest
{
    public RightFemurRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record RightFemurParamReq : BmdParamsAnalysisRequest
{
    public RightFemurParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record RightFemurFullReq : FullAnalysisRequest
{
    public RightFemurFullReq(FullAnalysisRequest parent) : base(parent) { }
}

// public record RightFemurFullReqIgnoreMaskForRoi : FullAnalysisButIgnoreMaskForRoiRequest
// {
//     public RightFemurFullReqIgnoreMaskForRoi(FullAnalysisButIgnoreMaskForRoiRequest parent) : base(parent) { }
// }

public record RightFemurAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.RightFemur;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public LeftFemurBoneDensity BoneDensity { get; init; }
    public FemurAHA AHA { get; init; }
    public Infor Infor { get; init; }
}

public record RightFemurRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.RightFemur;
    public Guid RoiId { get; init; }
    public Rectangle EditableFemoralNeck { get; init; }
    public StraightLine EditableFemoralNeckCentralLine { get; init; }
    public StraightLine EditableFemoralShaftCentralLine { get; init; }
    public StraightLine ShownFemoralNeckCentralLine { get; init; }
    public Triangle4 UpTriangle { get; init; }
    public Triangle DownTriangle { get; init; }
    public Rectangle MiddleSquare { get; init; }
    public Circle EditableFemoralHeadCircle { get; init; }
    public StraightLine ShownFemoralNeckNarrowLine { get; init; }
    public StraightLine ShownFemoralNeckNarrowWholeLine { get; init; }
}

/// <summary>
/// 右侧股骨
/// </summary>
public class RightFemurAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<RightFemurAnalysis> _logger;

    public RightFemurAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<RightFemurAnalysis>>();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<RightFemurRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<RightFemurParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}