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
public record BmdImage
{
    public IStorage.Image.ImageMeta ImageMeta { get; init; }
    public short[] ImageData { get; init; }
}

[SignalRSubject("double-energy-image")]
public record DoubleEnergyImage
{
    public Guid ScanId { get; init; }
    public BmdImage HighEnergyImage { get; init; }
    public BmdImage LowEnergyImage { get; init; }
}

public record ScanContext
{
    public StartScanReq ScanParam { get; init; }
    public RowScanFinished RowScanResult { get; init; }
}

public interface IReconExecutor
{
    public Task<DoubleEnergyImage> DoRecon(IEnumerable<RawImageData> rowData, Guid reconId, ScanContext scanContext);
}

public interface IReconFlow
{
    public Task StopRecon();
    /// image of one row scan data
    public IObservable<(Guid, DoubleEnergyImage)> OneRowBmdImageStream();
    /// one row by one row appended images
    public IObservable<DoubleEnergyImage> AccumulatedBmdImageStream();
    /// final image of a scan
    public IObservable<DoubleEnergyImage> BmdImageStream();
}