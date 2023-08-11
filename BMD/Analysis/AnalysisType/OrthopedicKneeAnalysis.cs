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

public record OrthopedicKneeAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.OrthopedicKnee;
    public Guid AnalysisId { get; init; }
}

public record OrthopedicKneeRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.OrthopedicKnee;
    public Guid RoiId { get; init; }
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

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}