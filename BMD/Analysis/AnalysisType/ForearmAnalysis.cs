namespace BMD.Analysis.AnalysisType;

public record ForearmRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record ForearmParamReq : BmdParamsAnalysisRequest
{
    
}

public record ForearmFullReq : FullAnalysisRequest
{
    
}

public record ForearmAysResult : AnalysisResult
{
    public new string Kind { get; init; } = "forearm-result";
}

public record ForearmRoi : ImageRoi
{
    public new string Kind { get; init; } = "forearm-roi";
}

/// <summary>
/// 前臂分析
/// </summary>
public class ForearmAnalysis : IAnalysis
{
    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        throw new NotImplementedException();
    }

    public async Task<AnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}