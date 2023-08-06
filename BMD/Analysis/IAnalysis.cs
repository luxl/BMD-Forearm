using BMD.Recon;

namespace BMD.Analysis;

public record ImageMask
{
    public Guid MaskId { get; init; }
    public int Width { get; init; }
    public int Height { get; init; }
    public short[] Data { get; init; } = {};
}

public record ImageRoi
{
    public string Kind { get; init; } = "base-roi";
    public Guid RoiId { get; init; }
}

public record ImageMaskAndRoi
{
    public ImageMask ImageMask { get; init; }
    public ImageRoi ImageRoi { get; init; }
}

public record AnalysisRequest
{
    public string Kind { get; init; } = "full";
    public Guid AnalysisId { get; init; }
    public Guid ScanId { get; init; }
    public DoubleEnergyImage Images { get; init; }
}

public record MaskAndRoiAnalysisRequest : AnalysisRequest
{
    public new string Kind => "roi-only";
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

public record AnalysisResult
{
    public string Kind { get; init; } = "base-result";
    public Guid AnalysisId { get; init; }
}

public interface IAnalysis
{
    // get image mask and roi first and then analysis
    public Task<ImageMaskAndRoi> GetImageMaskAndRoi(MaskAndRoiAnalysisRequest request);
    
    // should the sig be request?
    public Task<AnalysisResult> GetAnalysisResult(BmdParamsAnalysisRequest request);
}