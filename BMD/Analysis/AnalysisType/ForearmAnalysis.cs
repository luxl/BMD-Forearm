namespace BMD.Analysis.AnalysisType;

public record ForearmRoiReq : MaskAndRoiAnalysisRequest
{
    public ForearmRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }

}

public record ForearmParamReq : BmdParamsAnalysisRequest
{
    public ForearmParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record ForearmFullReq : FullAnalysisRequest
{
    public ForearmFullReq(FullAnalysisRequest parent) : base(parent) { }

}

public record ForearmBoneDensity
{
    public BoneDensityValue RadiusUD { get; init; }
    public BoneDensityValue UlnaUD { get; init; }
    public BoneDensityValue Radius33 { get; init; }
    public BoneDensityValue Ulna33 { get; init; }
    public BoneDensityValue UD { get; init; }
    public BoneDensityValue Position33 { get; init; }
    public BoneDensityValue RadiusAll { get; init; }
    public BoneDensityValue UlnaAll { get; init; }
    public BoneDensityValue All { get; init; }
}

public record ForearmInfor
{
    public double AvgTissueThickness { get; init; }
    public double TissuePerFat { get; init; }
    public double ForearmLength { get; init; }
}

public record ForearmAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.Forearm;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
    public ForearmBoneDensity BoneDensity { get; init; }
    public ForearmInfor Infor { get; init; }
}

public record ForearmRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.Forearm;
    public Guid RoiId { get; init; }
    public StraightLine TopLine { get; init; }
    public Rectangle Ud { get; init; }
    public StraightLine UdDividingLine { get; init; }
    public Rectangle Rect33 { get; init; }
    public StraightLine Rect33DividingLine { get; init; }
    public string LOR { get; init; }
}

/// <summary>
/// 前臂分析
/// </summary>
public class ForearmAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<ForearmAnalysis> _logger;

    public ForearmAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<ForearmAnalysis>>();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<ForearmRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<ForearmParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}