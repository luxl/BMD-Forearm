namespace BMD.Analysis.AnalysisType;

public record FullBodyRoiReq : MaskAndRoiAnalysisRequest
{
    public FullBodyRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record FullBodyParamReq : BmdParamsAnalysisRequest
{
    public FullBodyParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record FullBodyFullReq : FullAnalysisRequest
{
    public FullBodyFullReq(FullAnalysisRequest parent) : base(parent) { }
}

public record FullBodyBoneDensity
{
    public BoneDensityValue Head { get; init; }
    public BoneDensityValue LeftUpLimb { get; init; }
    public BoneDensityValue LeftLeg { get; init; }
    public BoneDensityValue LeftTrunk { get; init; }
    public BoneDensityValue LeftWB { get; init; }
    public BoneDensityValue RightUpLimb { get; init; }
    public BoneDensityValue RightLeg { get; init; }
    public BoneDensityValue RightTrunk { get; init; }
    public BoneDensityValue RightWB { get; init; }
    public BoneDensityValue Limb { get; init; }
    public BoneDensityValue Leg { get; init; }
    public BoneDensityValue Trunk { get; init; }
    public BoneDensityValue Rib { get; init; }
    public BoneDensityValue Pelvis { get; init; }
    public BoneDensityValue Spine { get; init; }
    public BoneDensityValue WB { get; init; }
}

public record FullBodyAHAValue
{
    public double TissuePerFat { get; init; }
    public double? Percentile { get; init; }
    public double Weight { get; init; }
    public double AreaPerFat { get; init; }
    public double Tissue { get; init; }
    public double Fat { get; init; }
    public double Lean { get; init; }
    public double BMC { get; init; }
    public double NonFat { get; init; }
}

public record FullBodyAHA
{
    public FullBodyAHAValue LeftUpLimb { get; init; }
    public FullBodyAHAValue LeftLeg { get; init; }
    public FullBodyAHAValue LeftTrunk { get; init; }
    public FullBodyAHAValue LeftWB { get; init; }
    public FullBodyAHAValue RightUpLimb { get; init; }
    public FullBodyAHAValue RightLeg { get; init; }
    public FullBodyAHAValue RightTrunk { get; init; }
    public FullBodyAHAValue RightWB { get; init; }
    public FullBodyAHAValue Limb { get; init; }
    public FullBodyAHAValue Leg { get; init; }
    public FullBodyAHAValue Trunk { get; init; }
    public FullBodyAHAValue Android { get; init; }
    public FullBodyAHAValue Gynoid { get; init; }
    public FullBodyAHAValue WB { get; init; }
}

/// <summary>
/// 全身分析结果
/// </summary>
public record FullBodyAysResult : IAnalysisResult
{
    public string Kind { get; init; } = ResultKindTypes.FullBody;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FullBodyBoneDensity BoneDensity { get; init; }
    public FullBodyAHA AHA { get; init; }
    public Infor Infor { get; init; }
}

/// <summary>
/// 全身图像ROI
/// </summary>
public record FullBodyRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.FullBody;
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
/// 全身
/// </summary>
public class FullBodyAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<FullBodyAnalysis> _logger;

    public FullBodyAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<FullBodyAnalysis>>();
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<FullBodyParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<FullBodyRoiReq>(_analyzer, request, false);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }
}