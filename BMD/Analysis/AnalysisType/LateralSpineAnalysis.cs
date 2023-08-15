namespace BMD.Analysis.AnalysisType;

public record LateralSpineRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record LateralSpineParamReq : BmdParamsAnalysisRequest
{
    
}

public record LateralSpineFullReq : FullAnalysisRequest
{
    
}

public record LateralSpineAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.LateralSpine;
    public Guid AnalysisId { get; init; }
}

public record LateralSpineRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.LateralSpine;
    public Guid RoiId { get; init; }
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

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}