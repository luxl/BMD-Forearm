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

public record OrthopedicHipAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.OrthopedicHip;
    public Guid AnalysisId { get; init; }
}

public record OrthopedicHipRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.OrthopedicHip;
    public Guid RoiId { get; init; }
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

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}