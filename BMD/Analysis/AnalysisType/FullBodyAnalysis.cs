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
    public Point[] Vertices { get; init; } = new Point[19];
    public int[] Head { get; init; } = new int[5]{0,1,2,3,4};
    public int[] UpLeftLimb { get; init; } = new int[2]{4,6};
    public int[] LeftForearm { get; init; } = new int[2]{6,11};
    public int[] UpRightLimb { get; init; } = new int[2]{0,5};
    public int[] RightLimb { get; init; } = new int[2];
    public int[] LeftSpine { get; init; } = new int[2];
    public int[] RightSpine { get; init; } = new int[2];
    public int[] LeftFemur { get; init; } = new int[2];
    public int[] RightFemur { get; init; } = new int[2];
    public int[] UpperFemur { get; init; } = new int[5];
    public int[] LeftThigh { get; init; } = new int[3];
    public int[] RightThigh { get; init; } = new int[3];
    public int[] MiddleThigh { get; init; } = new int[2];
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