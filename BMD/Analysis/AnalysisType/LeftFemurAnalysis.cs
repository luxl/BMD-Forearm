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

public record LeftFemurBoneDensity
{
    public BoneDensityValue Neck { get; init; }
    public BoneDensityValue UpNeck { get; init; }
    public BoneDensityValue DownNeck { get; init; }
    public BoneDensityValue Wards { get; init; }
    public BoneDensityValue GreaterTrochanter { get; init; }
    public BoneDensityValue FemoralShaft { get; init; }
    public BoneDensityValue All { get; init; }
}

public record HipJointAxisLength 
{
    public double ComparAvg { get; init; }
    public double Left { get; init; }
}

public record MechanicalAnalysis
{
    public string SideView { get; init; }
    public double MechanicalIndex { get; init; }
    public double CSMI { get; init; }
    public double CSA { get; init; }
    public double D1 { get; init; }
    public double D2 { get; init; }
    public double D3 { get; init; }
    public double Y { get; init; }
    public double Alpha { get; init; }
    public double Theta { get; init; }
}
public record LeftFemurAHA
{
    public required HipJointAxisLength HipJointAxisLength { get; init; }
    public double FemoralNeckAngle { get; init; }
    public required MechanicalAnalysis MechanicalAnalysis { get; init; }
}

public record LeftFemurAysResult : IAnalysisResult
{
    public new string Kind { get; init; } = ResultKindTypes.LeftFemur;
    public Guid AnalysisId { get; init; }
    public LeftFemurBoneDensity BoneDensity { get; init; }
    public LeftFemurAHA AHA { get; init; }
    public Infor Infor { get; init; }
}

public record LeftFemurRoi: IImageRoi
{
    public new string Kind { get; init; } = RoiKindTypes.LeftFemur;
    public Guid RoiId { get; init; }
    public Rectangle EditableFemoralNeck { get; init; }
    public StraightLine EditableCentralLine { get; init; }
    public StraightLine ShownCentralLine { get; init; }
    public Triangle UpTriangle { get; init; }
    public Triangle DownTriangle { get; init; }
    public Rectangle MiddleSquare { get; init; }
    public Circle EditableFemoralHeadCircle { get; init; }
    public StraightLine ShownFemoralNeckNarrowLine { get; init; }
}

/// <summary>
/// 左侧股骨分析
/// </summary>
public class LeftFemurAnalysis: IAnalysis
{
    private readonly AnalysisCmdRunner _analyzer;
    private readonly ILogger<LeftFemurAnalysis> _logger;

    public LeftFemurAnalysis(IServiceProvider serviceProvider)
    {
        _analyzer = serviceProvider.GetRequiredService<AnalysisCmdRunner>();
        _logger = serviceProvider.GetRequiredService<ILogger<LeftFemurAnalysis>>();
    }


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

        _logger.LogInformation("param ays start");
        var result = await _analyzer.CalcParams(req.Images, roi, req.ImageMaskAndRoi.ImageMask, req.PatientId,
            req.StudyId, req.ScanId, req.AnalysisId);
        _logger.LogInformation("param ays done");

        return result;
    }

    public async Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request)
    {
        var req = request switch
        {
            LeftFemurRoiReq r => r,
            _ => throw new Exception("Request must be LeftFemur request to start left-femur analysis")
        };
        var reqRoi = request.ImageRoi;
        
        var roi = reqRoi switch
        {
            null =>  new LeftFemurRoi
                            {
                                RoiId = Guid.NewGuid()
                            },
            _ => reqRoi
        };

        _logger.LogInformation("roi ays start");
        var roiAndMask = await _analyzer.CalcImageMaskAndRoi(req.Images, req.ImageRoi, req.PatientId, req.StudyId,
            req.ScanId, req.AnalysisId);
        _logger.LogInformation("roi ays done");

        return roiAndMask;
    }
}