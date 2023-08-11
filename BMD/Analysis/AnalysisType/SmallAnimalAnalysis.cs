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

public record SmallAnimalAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.SmallAnimal;
    public Guid AnalysisId { get; init; }
}

public record SmallAnimalRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.SmallAnimal;
    public Guid RoiId { get; init; }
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

    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        throw new NotImplementedException();
    }
}