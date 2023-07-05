using BMDControlClient;
using Storage;

namespace BMD.Recon;

public record BmdImage
{
    public IStorage.Image.ImageMeta ImageMeta { get; init; }
    public short[] ImageData { get; init; }
}

public interface IReconFlow
{
    public Task<BmdImage> DoRecon(IEnumerable<RawImageData> rowData, float scanWidth);
    public Task StopRecon();
    public IObservable<BmdImage> BmdImageStream();
}