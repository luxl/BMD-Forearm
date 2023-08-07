namespace BMD.Analysis.AnalysisType;

public record OrthostaticSpineRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record OrthostaticSpineParamReq : BmdParamsAnalysisRequest
{
    
}

public record OrthostaticSpineFullReq : FullAnalysisRequest
{
    
}
/// <summary>
/// 正位脊柱分析结果
/// </summary>
public record OrthostaticSpineAnalysisResult : AnalysisResult
{
    public new string Kind { get; init; } = "orthostatic-spine-result";
}

/// <summary>
/// 正位脊柱图像ROI
/// </summary>
public record OrthostaticSpineImageRoi : ImageRoi
{
    public new string Kind { get; init; } = "orthostatic-spine-roi";
}

/// <summary>
/// 正位脊柱分析
/// </summary>
public class OrthostaticSpineAnalysis: IAnalysis
{
    public async Task<AnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        var req = request switch
        {
            OrthostaticSpineRoiReq r => r,
            _ => throw new Exception("Request must be LeftFemur request to start left-femur analysis")
        };
        
        return new ImageMaskAndRoi
        {
            ImageMask = null,
            ImageRoi = new OrthostaticSpineImageRoi()
        };
    }
}