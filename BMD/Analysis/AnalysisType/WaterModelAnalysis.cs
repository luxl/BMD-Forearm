namespace BMD.Analysis.AnalysisType;

public record WaterModelRoiReq : MaskAndRoiAnalysisRequest
{
    public WaterModelRoiReq(MaskAndRoiAnalysisRequest parent): base(parent){}
}

public record WaterModelParamReq : BmdParamsAnalysisRequest
{
    public WaterModelParamReq(BmdParamsAnalysisRequest parent): base(parent) {}
}

public record WaterModelFullReq : FullAnalysisRequest
{
    public WaterModelFullReq(FullAnalysisRequest parent): base(parent) {}
}


public record SpineHeight
{
    public double L1 { get; init; }
    public double L2 { get; init; }
    public double L3 { get; init; }
    public double L4 { get; init; }
}

public record WaterModelRoi: IImageRoi
{
    public string Kind { get; init; } = RoiKindTypes.WaterModel;
    public Guid RoiId { get; init; }
    public StraightLine[] SpineLines { get; init; } = new StraightLine[5];
    public SpineHeight SpineHeight { get; init; }
    public WaterModelBoneDensity BoneDensity { get; init; }
}

public record WaterModelBoneDensityValue
{
    public double BMD { get; init; }
    public double BMC { get; init; }
    public double Area { get; init; }
}

public record WaterModelBoneDensity
{
    public WaterModelBoneDensityValue L1 { get; init; }
    public WaterModelBoneDensityValue L2 { get; init; }
    public WaterModelBoneDensityValue L3 { get; init; }
    public WaterModelBoneDensityValue L4 { get; init; }
}

public record WaterModelAysResult: IAnalysisResult
{
    public string Kind { get; init; } = ResultKindTypes.WaterModel;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
    public StraightLine[] SpineLines { get; init; } = new StraightLine[5];
    public SpineHeight SpineHeight { get; init; }
    public WaterModelBoneDensity BoneDensity { get; init; }
}

public class WaterModelAnalysis: IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<WaterModelAnalysis> _logger;

    public WaterModelAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetService<AnalysisCmdRunner>() ?? throw new InvalidOperationException();
        _logger = serviceProvider.GetRequiredService<ILogger<WaterModelAnalysis>>();
    }
    
    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        _logger.LogInformation("water-model roi ays start");
        // because roi and param calc at the same time, so just return null here, do calc at param step
        var roiAndMask = await AysRunner.CalcRoi<WaterModelRoiReq>(_analyzer, request);
        _logger.LogInformation("water-model roi ays done");

        return roiAndMask;
    }

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        _logger.LogInformation("param ays start");
        var result = (WaterModelAysResult)await AysRunner.CalcParam<WaterModelParamReq>(_analyzer, request);
        _logger.LogInformation("param ays done");

        return result;
    }
}