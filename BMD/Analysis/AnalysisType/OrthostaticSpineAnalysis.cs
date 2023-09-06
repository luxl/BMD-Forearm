using Newtonsoft.Json;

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

public record OrthSpinBoneDensity
{
    public BoneDensityValue L1 { get; init; }
    public BoneDensityValue L2 { get; init; }
    public BoneDensityValue L3 { get; init; }
    public BoneDensityValue L4 { get; init; }
    public BoneDensityValue L1L2 { get; init; }
    public BoneDensityValue L1L3 { get; init; }
    public BoneDensityValue L1L4 { get; init; }
    public BoneDensityValue L2L3 { get; init; }
    public BoneDensityValue L2L4 { get; init; }
    public BoneDensityValue L3L4 { get; init; }
}

public record EvaluationValue
{
    public double TissuePerFat { get; init; }
    public double TissuePerLean { get; init; }
    public double? Percentile { get; init; }
}

public record OrthSpinAHA
{
    public EvaluationValue WBEvaluation { get; init; }
    public EvaluationValue OrthostaticSpine { get; init; }
}

/// <summary>
/// 正位脊柱分析结果
/// </summary>
public record OrthostaticSpineAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.OrthostaticSpine;
    public Guid AnalysisId { get; init; }
    public OrthSpinBoneDensity BoneDensity { get; init; }
    public OrthSpinAHA AHA { get; init; }
    public Infor Infor { get; init; }
}

/// <summary>
/// 正位脊柱图像ROI
/// </summary>
public record OrthostaticSpineRoi : IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.OrthostaticSpine;
    public Guid RoiId { get; init; }
    public StraightLine[] SpineLines { get; init; } = new StraightLine[5];
}

/// <summary>
/// 正位脊柱分析
/// </summary>
public class OrthostaticSpineAnalysis: IAnalysis
{
    public async Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request)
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
            ImageRoi = new OrthostaticSpineRoi()
        };
    }
}