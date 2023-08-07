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

public record LateralSpineAysResult : AnalysisResult
{
    public new string Kind { get; init; } = "lateral-spine-result";
}

public record LateralSpineRoi : ImageRoi
{
    public new string Kind { get; init; } = "lateral-spine-roi";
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