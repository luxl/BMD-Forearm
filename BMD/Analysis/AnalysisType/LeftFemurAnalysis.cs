namespace BMD.Analysis.AnalysisType;

public record LeftFemurRoiReq : MaskAndRoiAnalysisRequest
{
    public LeftFemurRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record LeftFemurParamReq : BmdParamsAnalysisRequest
{
    public LeftFemurParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record LeftFemurFullReq : FullAnalysisRequest
{
    public LeftFemurFullReq(FullAnalysisRequest parent) : base(parent) { }
}

// public record LeftFemurFullReqIgnoreMaskForRoi : FullAnalysisButIgnoreMaskForRoiRequest
// {
//     public LeftFemurFullReqIgnoreMaskForRoi(FullAnalysisButIgnoreMaskForRoiRequest parent) : base(parent) { }
// }

public record LeftFemurBoneDensity
{
    public BoneDensityValue Neck { get; init; }
    public BoneDensityValue UpNeck { get; init; }
    public BoneDensityValue DownNeck { get; init; }
    public BoneDensityValue Wards { get; init; }
    public BoneDensityValue GreaterTrochanter { get; init; }
    public BoneDensityValue FemoralShaft { get; init; }
    public BoneDensityValue All { get; init; }
}

public record HipJointAxisLength
{
    public double ComparAvg { get; init; }
    public double Length { get; init; }
}

public record MechanicalAnalysis
{
    public string SideView { get; init; }
    public double MechanicalIndex { get; init; }
    public double CSMI { get; init; }
    public double CSA { get; init; }
    public double D1 { get; init; }
    public double D2 { get; init; }
    public double D3 { get; init; }
    public double Y { get; init; }
    public double Alpha { get; init; }
    public double Theta { get; init; }
}

public record HipGeometry
{
    public double NeckCorticalBoneWidth { get; init; }
    public double NeckCorticalBoneRatio { get; init; }
    public double ShaftCorticalBoneWidth { get; init; }
    public double ShaftCorticalBoneRatio { get; init; }

}
public record FemurAHA
{
    public required HipJointAxisLength HipJointAxisLength { get; init; }
    public double FemoralNeckAngle { get; init; }
    public double FemoralNeckMinWidth { get; init; }
    public required MechanicalAnalysis MechanicalAnalysis { get; init; }
    public HipGeometry HipGeometry { get; init; }
}

public record LeftFemurAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.LeftFemur;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
    public LeftFemurBoneDensity BoneDensity { get; init; }
    public FemurAHA AHA { get; init; }
    public Infor Infor { get; init; }
}

public record LeftFemurRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.LeftFemur;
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
/// 左侧股骨分析
/// </summary>
public class LeftFemurAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<LeftFemurAnalysis> _logger;

    public LeftFemurAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<LeftFemurAnalysis>>();
    }


    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<LeftFemurParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<LeftFemurRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }
}