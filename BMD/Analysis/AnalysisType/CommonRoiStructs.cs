namespace BMD.Analysis.AnalysisType;

public record struct Point
{
    public double X { get; init; }
    public double Y { get; init; }
}

public record struct StraightLine
{
    public Point L1 { get; init; }
    public Point L2 { get; init; }
}

public record struct Rectangle
{
    public Point R1 { get; init; }
    public Point R2 { get; init; }
    public Point R3 { get; init; }
    public Point R4 { get; init; }
}

public record struct Triangle
{
    public Point T1 { get; init; }
    public Point T2 { get; init; }
    public Point T3 { get; init; }
}

public record struct Triangle4
{
    public Point T1 { get; init; }
    public Point T2 { get; init; }
    public Point T3 { get; init; }
    public Point T4 { get; init; }   // T4 is possible to be the same as T3, so sometimes it looks like a triangle
}


public record struct Circle
{
    public Point Center { get; init; }
    public double Radius { get; init; }
}

public record struct BoneDensityValue
{
    public double BMD { get; init; }
    public double BMC { get; init; }
    public double Area { get; init; }
    public double? Tvalue { get; init; }
    public double? Zvalue { get; init; }
}

public record Orthopedic
{
    public double AvgTissueThickness { get; init; }
    public double TissuePerFat { get; init; }
}

public record struct Infor
{
    public double AvgTissueThickness { get; init; }
    public double TissuePerFat { get; init; }
}


public record FullBodyInfor
{
    public double AvgTissueThickness { get; init; }
    public double TissuePerFat { get; init; }
    public double BodyMassIndex { get; init; }
    public double FatMassIndex { get; init; }
    public double AGRatio { get; init; }
    public double VisceraFatMass { get; init; }
    public double VisceraFatVolume { get; init; }
    public double TrunkPerFat { get; init; }
    public double LegPerFat { get; init; }
    public double LimbsPerFat { get; init; }
    public double RelativeSkeletalMuscleIndex { get; init; }
    public double RestMetabolicRate { get; init; }
    public double TotalBodyWater { get; init; }
    public double IntracellularWater { get; init; }
    public double ExtracellularWater { get; init; }
}

public static class AysRunner
{
    public static async Task<ImageMaskAndRoi> CalcRoi<T>(AnalysisCmdRunner runner, MaskAndRoiAnalysisRequest request, bool hasMask = true) where T : MaskAndRoiAnalysisRequest
    {
        var req = request switch
        {
            T r => r,
            _ => throw new Exception($"Request must be {typeof(T)} request to start {typeof(T)} analysis")
        };

        var roiAndMask = await runner.CalcImageMaskAndRoi(req.Images, req.ImageRoi, req.ImageMask, req.PatientId, req.StudyId,
            req.ScanId, req.AnalysisId, hasMask);

        return roiAndMask;
    }

    public static async Task<IAnalysisResult> CalcParam<T>(AnalysisCmdRunner runner, BmdParamsAnalysisRequest request)
        where T : BmdParamsAnalysisRequest
    {
        var req = request switch
        {
            T r => r,
            _ => throw new Exception($"Request must be {typeof(T)} request to start {typeof(T)} analysis")
        };
        if (req.ImageMaskAndRoi is null)
        {
            throw new ArgumentException($"image mask and roi must not be null, scanId {req.ScanId}");
        }

        var result = await runner.CalcParams(req.Images, req.ImageMaskAndRoi.ImageRoi, req.ImageMaskAndRoi.ImageMask, req.PatientId,
            req.StudyId, req.ScanId, req.AnalysisId);

        return result;
    }
}