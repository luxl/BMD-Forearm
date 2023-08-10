using BMD.Recon;

namespace BMD.Analysis.AnalysisType;

public record LeftFemurRoiReq : MaskAndRoiAnalysisRequest
{
    
}

public record LeftFemurParamReq : BmdParamsAnalysisRequest
{
    
}

public record LeftFemurFullReq : FullAnalysisRequest
{
    
}

public record LeftFemurAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = "left-femur-result";
    public Guid AnalysisId { get; init; }
}

public record LeftFemurRoi: IImageRoi
{
    public new string Kind { get; init; } = "left-femur-roi";
    public Guid RoiId { get; init; }
    public string TestLeftFemur { get; init; }
}

/// <summary>
/// 左侧股骨分析
/// </summary>
public class LeftFemurAnalysis: IAnalysis
{
    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        var req = request switch
        {
            LeftFemurParamReq r => r,
            _ => throw new Exception("Request must be LeftFemur request to start left-femur analysis")
        };
        if (req.ImageMaskAndRoi is null)
        {
            throw new ArgumentException($"image mask and roi must not be null, scanId{req.ScanId}");
        }

        var roi = req.ImageMaskAndRoi.ImageRoi switch
        {
            LeftFemurRoi r => r,
            _ => throw new ArgumentException($"roi type is not left-femur-roi")
        };

        return new LeftFemurAysResult
        {
            AnalysisId = req.AnalysisId
        };
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        var req = request switch
        {
            LeftFemurRoiReq r => r,
            _ => throw new Exception("Request must be LeftFemur request to start left-femur analysis")
        };

        var roi = new LeftFemurRoi
        {
            RoiId = Guid.NewGuid()
        };

        return new ImageMaskAndRoi
        {
            ImageMask = new ImageMask(),
            ImageRoi = roi
        };
    }
}