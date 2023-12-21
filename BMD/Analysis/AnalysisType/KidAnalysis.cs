namespace BMD.Analysis.AnalysisType;

public record KidRoiReq : MaskAndRoiAnalysisRequest
{
    public KidRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record KidParamReq : BmdParamsAnalysisRequest
{
    public KidParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record KidFullReq : FullAnalysisRequest
{
    public KidFullReq(FullAnalysisRequest parent) : base(parent) { }
}

public record KidAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.Kid;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FullBodyBoneDensity BoneDensity { get; init; }
    public FullBodyAHA AHA { get; init; }
    public Infor Infor { get; init; }
}

public record KidRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.Kid;
    public Guid RoiId { get; init; }
    public Point[] Vertices { get; init; } = new Point[23];
    public int[] Head { get; init; } = new int[5] { 0, 1, 2, 3, 4 };
    public int[] UpLeftLimb { get; init; } = new int[2] { 4, 6 };
    public int[] LeftForearm { get; init; } = new int[2] { 6, 11 };
    public int[] UpRightLimb { get; init; } = new int[2] { 0, 5 };
    public int[] RightForearm { get; init; } = new int[2];
    public int[] LeftSpine { get; init; } = new int[2];
    public int[] RightSpine { get; init; } = new int[2];
    public int[] LeftFemur { get; init; } = new int[2];
    public int[] RightFemur { get; init; } = new int[2];
    public int[] UpperFemur { get; init; } = new int[5];
    public int[] LeftThigh { get; init; } = new int[3];
    public int[] RightThigh { get; init; } = new int[3];
    public int[] MiddleThigh { get; init; } = new int[2];
    public int[] Morphology { get; init; } = new int[4];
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
        var roiAndMask = await AysRunner.CalcRoi<KidRoiReq>(_analyzer, request, false);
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