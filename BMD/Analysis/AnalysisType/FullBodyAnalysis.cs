namespace BMD.Analysis.AnalysisType;

public record FullBodyRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record FullBodyParamReq : BmdParamsAnalysisRequest
{
    
}

public record FullBodyFullReq : FullAnalysisRequest
{
    
}

/// <summary>
/// 全身分析结果
/// </summary>
public record FullBodyAnalysisResult : AnalysisResult
{
    public new string Kind { get; init; } = "full-body-result";
}

/// <summary>
/// 全身图像ROI
/// </summary>
public record FullBodyImageRoi : ImageRoi
{
    public new string Kind { get; init; } = "full-body-roi";
}

/// <summary>
/// 全身
/// </summary>
public class FullBodyAnalysis: IAnalysis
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