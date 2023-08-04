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

public record RightFemurAysResult : AnalysisResult
{
    
}

public record RightFemurRoi : ImageRoi
{
    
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

    public async Task<AnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}