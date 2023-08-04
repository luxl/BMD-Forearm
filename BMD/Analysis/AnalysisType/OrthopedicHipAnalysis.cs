namespace BMD.Analysis.AnalysisType;

public record OrthopedicHipRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record OrthopedicHipParamReq : BmdParamsAnalysisRequest
{
    
}

public record OrthopedicHipFullReq : FullAnalysisRequest
{
    
}

public record OrthopedicHipAysResult : AnalysisResult
{
    
}

public record OrthopedicHipRoi : ImageRoi
{
    
}

/// <summary>
/// 矫形髋
/// </summary>
public class OrthopedicHipAnalysis: IAnalysis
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