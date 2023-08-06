namespace BMD.Analysis.AnalysisType;

public record SmallAnimalRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record SmallAnimalParamReq : BmdParamsAnalysisRequest
{
    
}

public record SmallAnimalFullReq : FullAnalysisRequest
{
    
}

public record SmallAnimalAysResult : AnalysisResult
{
    public new string Kind { get; init; } = "small-animal-result";
}

public record SmallAnimalRoi : ImageRoi
{
    public new string Kind { get; init; } = "small-animal-roi";
}

/// <summary>
/// 小动物
/// </summary>
public class SmallAnimalAnalysis : IAnalysis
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