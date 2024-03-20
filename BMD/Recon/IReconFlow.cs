using BMD.SignalRHub;
using BMDControlClient;
using Storage;

namespace BMD.Recon;

public static class DetectorFactors
{
    public const float Width = (float)4.070;
    public const float Length = (float)63.464;
}

public record ImageMinMax
{
    public double Min { get; init; }
    public double Max { get; init; }
}

[SignalRSubject("double-energy-image")]
public record ReconImage
{
    public required ImageMinMax ImageMinMax { get; init; }
    public IStorage.Image.ImageMeta ImageMeta { get; init; }
    public float[] ImageData { get; init; }
    //public required double Scale { get; init; }
}

public record PngImage
{
    public Guid Id { get; init; }
    public byte[] Data { get; init; }
}

// extra recon images for full body scan
public record FullBodyExtraImage
{
    /// <summary>
    /// 脂肪图像，二进制格式�?用于后续算法分析
    /// </summary>
    public required ReconImage FatImage { get; init; }
    /// <summary>
    /// 肌肉图像，二进制格式�?用于后续算法分析
    /// </summary>
    public required ReconImage LeanImage { get; init; }
    /// <summary>
    /// 骨骼图， PNG
    /// </summary>
    public PngImage BonePng { get; init; }
    /// <summary>
    /// 缁勭粐鍥撅紝 PNG
    /// </summary>
    public PngImage TissuePng { get; init; }
    /// <summary>
    /// 缁勭�?鑴傝偑鍥撅紝 PNG
    /// </summary>
    public PngImage TsuPerFatPng { get; init; }
    /// <summary>
    /// 楠ㄩ鑴傝偑鍚堟垚鍥撅紝PNG
    /// </summary>
    public PngImage BoneTsuPng { get; init; }
}

[SignalRSubject("double-energy-image")]
public record BmdAndCompositionImage
{
    public required Guid ScanId { get; init; }
    public required ReconImage Low { get; init; }
    public required ReconImage High { get; init; }
    public required ReconImage BmdImage { get; init; }
    public required ReconImage CompositionImage { get; init; }  // stand for Tissue
}

public record ScanContext
{
    public StartScanReq ScanParam { get; init; }
    public RowScanFinished RowScanResult { get; init; }
}

public interface IReconExecutor
{
    public Task<BmdAndCompositionImage> DoRecon(IEnumerable<RawImageData> rowData, Guid reconId, ScanContext scanContext);
    public ((Guid, ScanContext), BmdAndCompositionImage) MergeNewRowImage(((Guid, ScanContext), BmdAndCompositionImage) pre, ((Guid, ScanContext), BmdAndCompositionImage) curr);
}

public interface IReconFlow
{
    public Task StopRecon();
    /// image of one row scan data
    public IObservable<((Guid, ScanContext), BmdAndCompositionImage)> OneRowBmdImageStream();
    /// one row by one row appended images
    public IObservable<((Guid, ScanContext), BmdAndCompositionImage)> AccumulatedBmdImageStream();
    /// final image of a scan
    public IObservable<((Guid, ScanContext), BmdAndCompositionImage)> BmdImageStream();
}