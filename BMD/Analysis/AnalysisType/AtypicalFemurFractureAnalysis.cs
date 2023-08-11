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

public record AtypicalFemurFractureAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.AtypicalFemurFracture;
    public Guid AnalysisId { get; init; }
}

public record AtypicalFemurFractureRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.AtypicalFemurFracture;
    public Guid RoiId { get; init; }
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

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}