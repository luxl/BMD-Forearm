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

public record BiFemurAysResult : AnalysisResult
{
    
}

public record BiFemurRoi : ImageRoi
{
    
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

    public async Task<AnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}