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
    public new string Kind { get; init; } = "orthopedic-knee-result";
}

public record OrthopedicKneeRoi : ImageRoi
{
    public new string Kind { get; init; } = "orthopedic-knee-roi";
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