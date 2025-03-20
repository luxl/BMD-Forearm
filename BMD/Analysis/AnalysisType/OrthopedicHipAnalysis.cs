namespace BMD.Analysis.AnalysisType;

public record OrthopedicHipRoiReq : MaskAndRoiAnalysisRequest
{
    public OrthopedicHipRoiReq(MaskAndRoiAnalysisRequest parent) : base(parent) { }
}

public record OrthopedicHipParamReq : BmdParamsAnalysisRequest
{
    public OrthopedicHipParamReq(BmdParamsAnalysisRequest parent) : base(parent) { }
}

public record OrthopedicHipFullReq : FullAnalysisRequest
{
    public OrthopedicHipFullReq(FullAnalysisRequest parent) : base(parent) { }
}

public record StandardGruenBoneDensity
{
    public BoneDensityValue Area1 { get; init; }
    public BoneDensityValue Area2 { get; init; }
    public BoneDensityValue Area3 { get; init; }
    public BoneDensityValue Area4 { get; init; }
    public BoneDensityValue Area5 { get; init; }
    public BoneDensityValue Area6 { get; init; }
    public BoneDensityValue Area7 { get; init; }
}

public record EnhancedGruenBoneDensity
{
    public BoneDensityValue Area1A { get; init; }
    public BoneDensityValue Area1B { get; init; }
    public BoneDensityValue Area1C { get; init; }

    public BoneDensityValue Area2A { get; init; }
    public BoneDensityValue Area2B { get; init; }
    public BoneDensityValue Area2C { get; init; }

    public BoneDensityValue Area3A { get; init; }
    public BoneDensityValue Area3B { get; init; }
    public BoneDensityValue Area3C { get; init; }

    public BoneDensityValue Area4 { get; init; }

    public BoneDensityValue Area5A { get; init; }
    public BoneDensityValue Area5B { get; init; }
    public BoneDensityValue Area5C { get; init; }

    public BoneDensityValue Area6A { get; init; }
    public BoneDensityValue Area6B { get; init; }
    public BoneDensityValue Area6C { get; init; }

    public BoneDensityValue Area7A { get; init; }
    public BoneDensityValue Area7B { get; init; }
    public BoneDensityValue Area7C { get; init; }
}

public record OrthopedicHipAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.OrthopedicHip;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
    public StandardGruenBoneDensity BoneDensity { get; init; }
    public EnhancedGruenBoneDensity EnhancedGruenBoneDensity { get; init; }
    public Orthopedic Orthopedic { get; init; }
    public Infor Infor { get; init; }
}

public record OrthopedicHipRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.OrthopedicHip;
    public Guid RoiId { get; init; }
    public int LOR { get; init; }
    public Point[] A1 { get; init; }
    public Point[] A2 { get; init; }
    public Point[] A3 { get; init; }
    public Point[] A4 { get; init; }
    public Point[] A5 { get; init; }
    public Point[] A6 { get; init; }
    public Point[] A7 { get; init; }
    public Point[] EnhancedGruen { get; init; }
}

/// <summary>
/// 矫形髋
/// </summary>
public class OrthopedicHipAnalysis : IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<OrthopedicHipAnalysis> _logger;

    public OrthopedicHipAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<OrthopedicHipAnalysis>>();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("roi ays start");
        var roiAndMask = await AysRunner.CalcRoi<OrthopedicHipRoiReq>(_analyzer, request);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = await AysRunner.CalcParam<OrthopedicHipParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}