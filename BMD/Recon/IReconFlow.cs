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
    // /// <summary>
    // /// 脂肪图像，二进制格式， 用于后续算法分析
    // /// </summary>
    // public required ReconImage FatImage { get; init; }
    // /// <summary>
    // /// 肌肉图像，二进制格式， 用于后续算法分析
    // /// </summary>
    // public required ReconImage LeanImage { get; init; }
    /// <summary>
    /// 骨骼图， PNG
    /// </summary>
    public PngImage BonePng { get; init; }
    /// <summary>
    /// 组织图， PNG
    /// </summary>
    public PngImage TissuePng { get; init; }
    /// <summary>
    /// 组织%脂肪图， PNG
    /// </summary>
    public PngImage TsuPerFatPng { get; init; }
    /// <summary>
    /// 骨骼脂肪合成图，PNG
    /// </summary>
    public PngImage BoneTsuPng { get; init; }
}

[SignalRSubject("double-energy-image")]
public record BmdAndCompositionImage
{
    public Guid ScanId { get; init; }
    public ReconImage BmdImage { get; init; }
    public ReconImage CompositionImage { get; init; }  // stand for Tissue
    
    // 全身骨密度机器，为了作假（效果好看），可能需要显示高能图，而不是骨密度图；但是也有可能不需要显示
    public ReconImage? HighImg { get; init; }
    public ReconImage? LowImg { get; init; }
    public ReconImage? FatImg { get; init; }
    public ReconImage? LeanImg { get; init; }
    public FullBodyExtraImage? FullBodyExtraImage { get; init; }
}

public record FullBodyExtraPngImage
{
    public byte[] BonePng { get; init; }
    public byte[] TissuePng { get; init; }
    public byte[] TsuPerFatPng { get; init; }
    public byte[] BoneTsuPng { get; init; }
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