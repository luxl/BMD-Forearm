using BMD.SignalRHub;
using BMDControlClient;
using MessagePack;
using Storage;

namespace BMD.Recon;

public static class DetectorFactors
{
    public const float Width = (float)4.070;
    public const float Length = (float)63.464;
}

[SignalRSubject("double-energy-image")]
public record ReconImage
{
    public IStorage.Image.ImageMeta ImageMeta { get; init; }
    public short[] ImageData { get; init; }
    //public required double Scale { get; init; }
}

[SignalRSubject("double-energy-image")]
public record BmdAndCompositionImage
{
    public Guid ScanId { get; init; }
    public ReconImage BmdImage { get; init; }
    public ReconImage CompositionImage { get; init; }  // stand for Tissue
}

public record ScanContext
{
    public StartScanReq ScanParam { get; init; }
    public RowScanFinished RowScanResult { get; init; }
}

public interface IReconExecutor
{
    public Task<BmdAndCompositionImage> DoRecon(IEnumerable<RawImageData> rowData, Guid reconId, ScanContext scanContext);
    public (Guid, BmdAndCompositionImage) MergeNewRowImage((Guid, BmdAndCompositionImage) pre, (Guid, BmdAndCompositionImage) curr);
}

public interface IReconFlow
{
    public Task StopRecon();
    /// image of one row scan data
    public IObservable<(Guid, BmdAndCompositionImage)> OneRowBmdImageStream();
    /// one row by one row appended images
    public IObservable<(Guid, BmdAndCompositionImage)> AccumulatedBmdImageStream();
    /// final image of a scan
    public IObservable<(Guid, BmdAndCompositionImage)> BmdImageStream();
}