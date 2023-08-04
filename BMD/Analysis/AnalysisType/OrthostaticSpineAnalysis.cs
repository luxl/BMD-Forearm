using BMD.Recon;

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
    
}

/// <summary>
/// 正位脊柱图像ROI
/// </summary>
public record OrthostaticSpineImageRoi : ImageRoi
{
    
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
        throw new NotImplementedException();
    }
}