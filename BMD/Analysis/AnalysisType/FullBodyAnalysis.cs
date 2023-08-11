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
public record FullBodyAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.FullBody;
    public Guid AnalysisId { get; init; }
}

/// <summary>
/// 全身图像ROI
/// </summary>
public record FullBodyRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.FullBody;
    public Guid RoiId { get; init; }
}

/// <summary>
/// 全身
/// </summary>
public class FullBodyAnalysis: IAnalysis
{
    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}