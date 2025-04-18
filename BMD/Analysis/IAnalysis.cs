using BMD.Analysis.AnalysisType;
using BMD.Recon;
using JsonSubTypes;
using MessagePack;

namespace BMD.Analysis;

public record ImageMask
{
    public Guid MaskId { get; init; }
    public int Width { get; init; }
    public int Height { get; init; }
    public short[] Data { get; init; } = [];
}

[Union(0, typeof(AtypicalFemurFractureRoi))]
[Union(1, typeof(BiFemurRoi))]
[Union(2, typeof(ForearmRoi))]
[Union(3, typeof(FullBodyRoi))]
[Union(4, typeof(HandRoi))]
[Union(5, typeof(KidRoi))]
[Union(6, typeof(LateralSpineRoi))]
[Union(7, typeof(LeftFemurRoi))]
[Union(8, typeof(OrthopedicHipRoi))]
[Union(9, typeof(OrthopedicKneeRoi))]
[Union(10, typeof(OrthostaticSpineRoi))]
[Union(11, typeof(RightFemurRoi))]
[Union(12, typeof(SmallAnimalRoi))]
[Union(13, typeof(WaterModelRoi))]
[Newtonsoft.Json.JsonConverter(typeof(JsonSubtypes), "Kind")]
[JsonSubtypes.KnownSubType(typeof(LeftFemurRoi), RoiKindTypes.LeftFemur)]
[JsonSubtypes.KnownSubType(typeof(AtypicalFemurFractureRoi), RoiKindTypes.AtypicalFemurFracture)]
[JsonSubtypes.KnownSubType(typeof(BiFemurRoi), RoiKindTypes.BiFemur)]
[JsonSubtypes.KnownSubType(typeof(ForearmRoi), RoiKindTypes.Forearm)]
[JsonSubtypes.KnownSubType(typeof(FullBodyRoi), RoiKindTypes.FullBody)]
[JsonSubtypes.KnownSubType(typeof(HandRoi), RoiKindTypes.Hand)]
[JsonSubtypes.KnownSubType(typeof(KidRoi), RoiKindTypes.Kid)]
[JsonSubtypes.KnownSubType(typeof(LateralSpineRoi), RoiKindTypes.LateralSpine)]
[JsonSubtypes.KnownSubType(typeof(OrthopedicHipRoi), RoiKindTypes.OrthopedicHip)]
[JsonSubtypes.KnownSubType(typeof(OrthopedicKneeRoi), RoiKindTypes.OrthopedicKnee)]
[JsonSubtypes.KnownSubType(typeof(OrthostaticSpineRoi), RoiKindTypes.OrthostaticSpine)]
[JsonSubtypes.KnownSubType(typeof(RightFemurRoi), RoiKindTypes.RightFemur)]
[JsonSubtypes.KnownSubType(typeof(SmallAnimalRoi), RoiKindTypes.SmallAnimal)]
[JsonSubtypes.KnownSubType(typeof(WaterModelRoi), RoiKindTypes.WaterModel)]
public interface IImageRoi
{
    public string Kind { get; init; }
    public Guid RoiId { get; init; }
}

public record ImageRoi : IImageRoi
{
    public string Kind { get; init; } = "base-roi";
    public Guid RoiId { get; init; }
}

public record ImageMaskAndRoi
{
    public ImageMask? ImageMask { get; init; }
    public IImageRoi ImageRoi { get; init; }
}

public record AnalysisRequest
{
    public string Kind { get; init; } = "base";
    public Guid PatientId { get; init; }
    public Guid StudyId { get; init; }
    public Guid AnalysisId { get; init; }
    public Guid ScanId { get; init; }
    public BmdAndCompositionImage Images { get; init; }
}

public record MaskAndRoiAnalysisRequest : AnalysisRequest
{
    public new string Kind => "roi-only";
    public IImageRoi? ImageRoi { get; init; }
    public ImageMask? ImageMask { get; init; }
}

public record BmdParamsAnalysisRequest : AnalysisRequest
{
    public new string Kind => "params-only";
    public ImageMaskAndRoi? ImageMaskAndRoi { get; init; }
}

public record FullAnalysisRequest : AnalysisRequest
{
    public new string Kind => "full";
    public  bool IgnoreMaskForRoi { get; init; } 
    public IImageRoi? ImageRoi { get; init; }
    public ImageMask? ImageMask { get; init; }
}

// public record FullAnalysisButIgnoreMaskForRoiRequest : AnalysisRequest
// {
//     public new string Kind => "full";
//     public IImageRoi? ImageRoi { get; init; }
//     public ImageMask? ImageMask { get; init; }
// }

[Union(0, typeof(AtypicalFemurFractureAysResult))]
[Union(1, typeof(BiFemurAysResult))]
[Union(2, typeof(ForearmAysResult))]
[Union(3, typeof(FullBodyAysResult))]
[Union(4, typeof(HandAysResult))]
[Union(5, typeof(KidAysResult))]
[Union(6, typeof(LateralSpineAysResult))]
[Union(7, typeof(LeftFemurAysResult))]
[Union(8, typeof(OrthopedicHipAysResult))]
[Union(9, typeof(OrthopedicKneeAysResult))]
[Union(10, typeof(OrthostaticSpineAysResult))]
[Union(11, typeof(RightFemurAysResult))]
[Union(12, typeof(SmallAnimalAysResult))]
[Union(13, typeof(WaterModelAysResult))]
[Newtonsoft.Json.JsonConverter(typeof(JsonSubtypes), "Kind")]
[JsonSubtypes.KnownSubType(typeof(LeftFemurAysResult), ResultKindTypes.LeftFemur)]
[JsonSubtypes.KnownSubType(typeof(AtypicalFemurFractureAysResult), RoiKindTypes.AtypicalFemurFracture)]
[JsonSubtypes.KnownSubType(typeof(BiFemurAysResult), ResultKindTypes.BiFemur)]
[JsonSubtypes.KnownSubType(typeof(ForearmAysResult), ResultKindTypes.Forearm)]
[JsonSubtypes.KnownSubType(typeof(FullBodyAysResult), ResultKindTypes.FullBody)]
[JsonSubtypes.KnownSubType(typeof(HandAysResult), ResultKindTypes.Hand)]
[JsonSubtypes.KnownSubType(typeof(KidAysResult), ResultKindTypes.Kid)]
[JsonSubtypes.KnownSubType(typeof(LateralSpineAysResult), ResultKindTypes.LateralSpine)]
[JsonSubtypes.KnownSubType(typeof(OrthopedicHipAysResult), ResultKindTypes.OrthopedicHip)]
[JsonSubtypes.KnownSubType(typeof(OrthopedicKneeAysResult), ResultKindTypes.OrthopedicKnee)]
[JsonSubtypes.KnownSubType(typeof(OrthostaticSpineAysResult), ResultKindTypes.OrthostaticSpine)]
[JsonSubtypes.KnownSubType(typeof(RightFemurAysResult), ResultKindTypes.RightFemur)]
[JsonSubtypes.KnownSubType(typeof(SmallAnimalAysResult), ResultKindTypes.SmallAnimal)]
[JsonSubtypes.KnownSubType(typeof(WaterModelAysResult), ResultKindTypes.WaterModel)]
public interface IAnalysisResult
{
    public string Kind { get; init; }
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
}

public record AnalysisResult : IAnalysisResult
{
    public string Kind { get; init; } = "base-result";
    public Guid AnalysisId { get; init; }
    public BmdTChartResult? BmdTChartResult { get; init; }
    public FractureRiskResult? FractureRisk { get; init; }
}

public interface IAnalysis
{
    // get image mask and roi first and then analysis
    public Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request);

    // should the sig be request?
    public Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request);
}

public record BmdTMiddlePointValue
{
    public double X { get; init; }
    public double Y { get; init; }
}

public record BmdTMiddlePoint
{
    public BmdTMiddlePointValue P1 { get; init; }
    public BmdTMiddlePointValue P2 { get; init; }
    public BmdTMiddlePointValue P3 { get; init; }
    public BmdTMiddlePointValue P4 { get; init; }
    public BmdTMiddlePointValue P5 { get; init; }
    public BmdTMiddlePointValue P6 { get; init; }
    public BmdTMiddlePointValue P7 { get; init; }
    public BmdTMiddlePointValue P8 { get; init; }
}

public record BmdTValue
{
    public int Label { get; init; }
    public double[] BMD { get; init; }
    public int[] Xrange { get; init; }
    public BmdTMiddlePoint MiddlePoint { get; init; }
}

public record BmdTChartResult
{
    public string Kind { get; init; }
    public string Sex { get; init; }
    public string[] SearchKey { get; init; }
    public double Weight { get; init; }
    public int[] Tvalue { get; init; }
    public string Country => "CHINA_SFLB";
    public BmdTValue[] BMD_T { get; init; }
}

