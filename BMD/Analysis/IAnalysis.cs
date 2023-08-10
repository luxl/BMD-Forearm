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
    public short[] Data { get; init; } = Array.Empty<short>();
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
[Newtonsoft.Json.JsonConverter(typeof(JsonSubtypes), "Kind")]
[JsonSubtypes.KnownSubType(typeof(LeftFemurRoi), "left-femur-roi")]
public interface IImageRoi
{
    public string Kind { get; init; }
    public Guid RoiId { get; init; }
}

public record ImageRoi: IImageRoi
{
    public string Kind { get; init; } = "base-roi";
    public Guid RoiId { get; init; }
}

public record ImageMaskAndRoi
{
    public ImageMask ImageMask { get; init; }
    public IImageRoi ImageRoi { get; init; }
}

public record AnalysisRequest
{
    public string Kind { get; init; } = "base";
    public Guid AnalysisId { get; init; }
    public Guid ScanId { get; init; }
    public DoubleEnergyImage Images { get; init; }
}

public record MaskAndRoiAnalysisRequest : AnalysisRequest
{
    public new string Kind => "roi-only";
    public IImageRoi? ImageRoi { get; init; }
}

public record BmdParamsAnalysisRequest : AnalysisRequest
{
    public new string Kind => "params-only";
    public ImageMaskAndRoi? ImageMaskAndRoi { get; init; }
}

public record FullAnalysisRequest : AnalysisRequest
{
    public new string Kind => "full";
}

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
[Union(10, typeof(OrthostaticSpineAnalysisResult))]
[Union(11, typeof(RightFemurAysResult))]
[Union(12, typeof(SmallAnimalAysResult))]
public interface IAnalysisResult
{
    public string Kind { get; init; }
    public Guid AnalysisId { get; init; }
}

public record AnalysisResult: IAnalysisResult
{
    public string Kind { get; init; } = "base-result";
    public Guid AnalysisId { get; init; }
}

public interface IAnalysis
{
    // get image mask and roi first and then analysis
    public Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request);
    
    // should the sig be request?
    public Task<IAnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request);
}