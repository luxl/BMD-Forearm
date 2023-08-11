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

public record HandAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.Hand;
    public Guid AnalysisId { get; init; }
}

public record HandRoi : IImageRoi
{
    public new string Kind { get; init; } = "hand-roi";
    public Guid RoiId { get; init; }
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

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}