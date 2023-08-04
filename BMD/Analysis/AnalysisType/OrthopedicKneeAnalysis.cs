namespace BMD.Analysis.AnalysisType;

public record OrthopedicKneeRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record OrthopedicKneeParamReq : BmdParamsAnalysisRequest
{
    
}

public record OrthopedicKneeFullReq : FullAnalysisRequest
{
    
}

public record OrthopedicKneeAysResult : AnalysisResult
{
    
}

public record OrthopedicKneeRoi : ImageRoi
{
    
}

/// <summary>
/// 矫形膝分析
/// </summary>
public class OrthopedicKneeAnalysis: IAnalysis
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