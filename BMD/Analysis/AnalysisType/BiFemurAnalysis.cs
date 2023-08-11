namespace BMD.Analysis.AnalysisType;

public record BiFemurRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record BiFemurParamReq : BmdParamsAnalysisRequest
{
    
}

public record BiFemurFullReq : FullAnalysisRequest
{
    
}

public record BiFemurAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.BiFemur;
    public Guid AnalysisId { get; init; }
}

public record BiFemurRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.BiFemur;
    public Guid RoiId { get; init; }
}

/// <summary>
/// 双侧股骨
/// </summary>
public class BiFemurAnalysis : IAnalysis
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