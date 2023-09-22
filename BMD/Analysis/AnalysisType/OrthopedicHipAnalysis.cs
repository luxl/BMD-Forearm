namespace BMD.Analysis.AnalysisType;

public record OrthopedicHipRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record OrthopedicHipParamReq : BmdParamsAnalysisRequest
{
    
}

public record OrthopedicHipFullReq : FullAnalysisRequest
{
    
}

public record OrthopedicHipAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.OrthopedicHip;
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
}

public record OrthopedicHipRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.OrthopedicHip;
    public Guid RoiId { get; init; }
}

/// <summary>
/// 矫形髋
/// </summary>
public class OrthopedicHipAnalysis: IAnalysis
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