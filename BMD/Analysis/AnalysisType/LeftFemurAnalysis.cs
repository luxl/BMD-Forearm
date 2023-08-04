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

public record LeftFemurAnalysisResult : AnalysisResult
{
    
}

public record LeftFemurImageRoi : ImageRoi
{
    
}

/// <summary>
/// 左侧股骨分析
/// </summary>
public class LeftFemurAnalysis: IAnalysis
{
    // private readonly LeftFemurAnalysisRequest _request;
    // public LeftFemurAnalysis(LeftFemurAnalysisRequest request)
    // {
    //     _request = request;
    // }
    
    public async Task<AnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
    {
        var req = request switch
        {
            LeftFemurParamReq r => r,
            _ => throw new Exception("Request must be LeftFemur request to start left-femur analysis")
        };
        throw new NotImplementedException();
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        var req = request switch
        {
            LeftFemurRoiReq r => r,
            _ => throw new Exception("Request must be LeftFemur request to start left-femur analysis")
        };
        throw new NotImplementedException();
    }
}