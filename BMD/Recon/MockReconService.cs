using System.Reactive.Linq;
using BMD.Scan;
using BMDControlClient;

namespace BMD.Recon;

public class MockReconService: IReconFlow
{
    private readonly IScanFlow _scanService;

    public MockReconService(IScanFlow scanService)
    {
        _scanService = scanService;
    }

    public async Task<BmdImage> DoRecon(IEnumerable<RawImageData> rowData, float scanWidth)
    {
        throw new NotImplementedException();
    }

    public async Task StopRecon()
    {
        throw new NotImplementedException();
    }

    public IObservable<BmdImage> BmdImageStream()
    {
        var oneRowImageStream = _scanService.RawImageDataStream().SelectMany(rowData =>
        {
            // if this row data result is not successful, then do not do recon
            if (rowData.Item2.Item1.Code != 0)
            {
                return Observable.Empty<BmdImage>();
            }
            
            return Observable.FromAsync(async () => await DoRecon(rowData.Item1, rowData.Item2.Item2.ScanWidth));
        });

        return oneRowImageStream
            .GroupBy(img => img.ImageMeta.Image.Id)
            .Select(imgs =>
            {
                // todo: append new row image to make new image
                return imgs.Scan(new BmdImage { }, (acc, curr) => curr);
            })
            .Switch().Publish().RefCount();
    }
}