namespace BMD.Analysis.AnalysisType;

public record AtypicalFemurFractureRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record AtypicalFemurFractureParamReq : BmdParamsAnalysisRequest
{
    
}

public record AtypicalFemurFractureFullReq : FullAnalysisRequest
{
    
}

public record AtypicalFemurFractureAysResult : AnalysisResult
{
    public new string Kind { get; init; } = "atypical-femur-result";
}

public record AtypicalFemurFractureRoi : ImageRoi
{
    public new string Kind { get; init; } = "atypical-femur-roi";
}

/// <summary>
/// 非典型股骨骨折
/// </summary>
public class AtypicalFemurFractureAnalysis : IAnalysis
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