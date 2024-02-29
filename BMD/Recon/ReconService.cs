using BMD.Scan;
using DataModel;
using Microsoft.OpenApi.Extensions;
using Storage;
using System.Reactive.Linq;
using BMD.SignalRHub;

namespace BMD.Recon;

public class ReconService : IReconFlow
{
    private readonly IScanFlow _scanService;
    private readonly IReconExecutor _reconExecutor;
    private readonly ILogger<ReconService> _logger;
    private readonly IObservable<IObservable<((Guid, ScanContext), BmdAndCompositionImage)>> _highOrderImage;
    private readonly IObservable<IObservable<((Guid, ScanContext), BmdAndCompositionImage)>> _highOrderAccuImages;

    public ReconService(IScanFlow scanService, IReconExecutor reconExecutor, ILogger<ReconService> logger)
    {
        _scanService = scanService;
        _reconExecutor = reconExecutor;
        _logger = logger;
        _highOrderImage = InitHighOrderImageStream();
        _highOrderAccuImages = InitHighOrderAccuImages();

        // Observable.Interval(TimeSpan.FromMilliseconds(100))
        //     .Window(TimeSpan.FromSeconds(1))
        //     .Select(x => x.Delay(TimeSpan.FromSeconds(3)))
        //     .Merge()
        //     .Subscribe(i => Console.WriteLine(i));
    }

    public async Task StopRecon()
    {
        throw new NotImplementedException();
    }

    private IObservable<IObservable<((Guid, ScanContext), BmdAndCompositionImage)>> InitHighOrderImageStream()
    {
        // this stream needs to be hot, because it will be subscribed many times, we do not want start from the beginning
        return _scanService.OneRowRawImageDataStream()
            .Window(_scanService.ScanResultEvents()  )
            .Select(rowDatas =>
            {
                return rowDatas.Select(rowData =>
                {
                    var (oneRowData, ((reconId, result), scanParam)) = rowData;
                    // if this row data result is not successful, then do not do recon
                    if (result.Code != 0)
                    {
                        return Observable.Empty<((Guid, ScanContext), BmdAndCompositionImage)>();
                    }

                    return Observable.FromAsync(async () => await _reconExecutor.DoRecon(oneRowData, reconId, new ScanContext
                    {
                        ScanParam = scanParam,
                        RowScanResult = result
                    }))
                        .Select(img => ((reconId, new ScanContext{ScanParam = scanParam, RowScanResult = result}), img))
                        .Catch((Exception e) =>
                        {
                            _logger.LogError("Recon failed with exception: {E}", e.ToString());
                            return Observable.Empty<((Guid, ScanContext), BmdAndCompositionImage)>();
                        });
                })
                    .Concat()  // wait until last recon done
                    .Publish().RefCount();
            })
            .Publish().RefCount();
    }

    public IObservable<((Guid, ScanContext), BmdAndCompositionImage)> OneRowBmdImageStream()
    {
        return _highOrderImage.Merge();
    }

    private static ReconImage MakeEmptyBmdImage()
    {
        return new ReconImage
        {
            ImageMinMax = new ImageMinMax
            {
                Min = 0,
                Max = 2
            },
            ImageMeta = new IStorage.Image.ImageMeta(
                new ImageSchema.Image
                {
                    Id = Guid.Empty,
                    DataType = DataModel.Types.Image.DataType.SmallEndianInt16.GetDisplayName()
                },
                new ImageSchema.ImageAffine
                {
                    Id = Guid.Empty,
                    M11 = 0,
                    M12 = 0,
                    M13 = 0,
                    M14 = 0,
                    M21 = 0,
                    M22 = 0,
                    M23 = 0,
                    M24 = 0,
                    M31 = 0,
                    M32 = 0,
                    M33 = 0,
                    M34 = 0,
                    M41 = 0,
                    M42 = 0,
                    M43 = 0,
                    M44 = 0
                },
                new ImageSchema.ImageShape
                {
                    Id = default,
                    X = 0,
                    Y = 0,
                    Z = 0
                },
                null
            ),
            ImageData = []
        };
    }

    private static BmdAndCompositionImage MakeEmptyDoubleEnergyImage()
    {
        return new BmdAndCompositionImage
        {
            ScanId = Guid.Empty,
            Low = MakeEmptyBmdImage(),
            High = MakeEmptyBmdImage(),
            BmdImage = MakeEmptyBmdImage(),
            CompositionImage = MakeEmptyBmdImage()
        };
    }

    private IObservable<IObservable<((Guid, ScanContext), BmdAndCompositionImage)>> InitHighOrderAccuImages()
    {
        return _highOrderImage
            .Select(imgs =>
            {
                // append new row image to make new image
                return imgs
                    // .Select(tuple => )
                    // .Select((tuple => tuple.Item2))
                    .Scan(((Guid.Empty, new ScanContext()), MakeEmptyDoubleEnergyImage()), _reconExecutor.MergeNewRowImage);
                
            })
            .Replay(1)
            // .Publish()
            .RefCount();
    }

    public IObservable<((Guid, ScanContext), BmdAndCompositionImage)> AccumulatedBmdImageStream()
    {
        return _highOrderAccuImages
            .Merge()  // this has to be merge, can not use switch, or no image will get
            .GroupBy(m => m.Item1.Item1)
            .Switch()
            .Publish().RefCount();
    }

    public IObservable<((Guid, ScanContext), BmdAndCompositionImage)> BmdImageStream()
    {
        return _highOrderAccuImages
            .Select(images => images.TakeLast(1))
            .Merge()
            .Publish().RefCount();
    }
}