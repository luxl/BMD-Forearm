namespace BMD.Analysis.AnalysisType;

public record RightFemurRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record RightFemurParamReq : BmdParamsAnalysisRequest
{
    
}

public record RightFemurFullReq : FullAnalysisRequest
{
    
}

public record RightFemurAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.RightFemur;
    public Guid AnalysisId { get; init; }
}

public record RightFemurRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.RightFemur;
    public Guid RoiId { get; init; }
}

/// <summary>
/// 右侧股骨
/// </summary>
public class RightFemurAnalysis : IAnalysis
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