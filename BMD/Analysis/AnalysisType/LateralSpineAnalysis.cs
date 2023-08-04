namespace BMD.Analysis.AnalysisType;

public record LateralSpineRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record LateralSpineParamReq : BmdParamsAnalysisRequest
{
    
}

public record LateralSpineKneeFullReq : FullAnalysisRequest
{
    
}

public record LateralSpineAysResult : AnalysisResult
{
    
}

public record LateralSpineRoi : ImageRoi
{
    
}

/// <summary>
/// 侧位脊柱分析
/// </summary>
public class LateralSpineAnalysis : IAnalysis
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