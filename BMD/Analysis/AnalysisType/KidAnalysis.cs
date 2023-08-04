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

public record KidAysResult : AnalysisResult
{
    
}

public record KidRoi : ImageRoi
{
    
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

    public async Task<AnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}