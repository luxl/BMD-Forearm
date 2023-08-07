namespace BMD.Analysis.AnalysisType;

public record HandRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record HandParamReq : BmdParamsAnalysisRequest
{
    
}

public record HandFullReq : FullAnalysisRequest
{
    
}

public record HandAysResult : AnalysisResult
{
    public new string Kind { get; init; } = "hand-result";
}

public record HandRoi : ImageRoi
{
    public new string Kind { get; init; } = "hand-roi";
}

/// <summary>
/// 手臂
/// </summary>
public class HandAnalysis : IAnalysis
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