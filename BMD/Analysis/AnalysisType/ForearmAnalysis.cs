namespace BMD.Analysis.AnalysisType;

public record ForearmRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record ForearmParamReq : BmdParamsAnalysisRequest
{
    
}

public record ForearmFullReq : FullAnalysisRequest
{
    
}

public record ForearmAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.Forearm;
    public Guid AnalysisId { get; init; }
}

public record ForearmRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.Forearm;
    public Guid RoiId { get; init; }
    public StraightLine TopLine { get; init; }
    public Rectangle Ud { get; init; }
    public StraightLine UdDividingLine { get; init; }
    public Rectangle Rect33 { get; init; }
    public StraightLine Rect33DividingLine { get; init; }
}

/// <summary>
/// 前臂分析
/// </summary>
public class ForearmAnalysis : IAnalysis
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