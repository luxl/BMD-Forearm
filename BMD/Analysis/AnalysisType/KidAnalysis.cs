namespace BMD.Analysis.AnalysisType;

public record KidRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record KidParamReq : BmdParamsAnalysisRequest
{
    
}

public record KidFullReq : FullAnalysisRequest
{
    
}

public record KidAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = "kid-result";
    public Guid AnalysisId { get; init; }
}

public record KidRoi : IImageRoi
{
    public new string Kind { get; init; } = "kid-roi";
    public Guid RoiId { get; init; }
}

/// <summary>
/// 儿童
/// </summary>
public class KidAnalysis : IAnalysis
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