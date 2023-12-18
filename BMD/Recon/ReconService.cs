using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using BMD.Scan;
using BMDControlClient;
using DataModel;
using Microsoft.OpenApi.Extensions;
using Storage;

namespace BMD.Recon;

public class ReconService: IReconFlow
{
    private readonly IScanFlow _scanService;
    private readonly IReconExecutor _reconExecutor;
    private readonly ILogger<ReconService> _logger;
    private readonly IObservable<IObservable<(Guid, BmdAndCompositionImage)>> _highOrderImage;
    private readonly IObservable<IObservable<BmdAndCompositionImage>> _highOrderAccuImages;

    public ReconService(IScanFlow scanService, IReconExecutor reconExecutor, ILogger<ReconService> logger)
    {
        _scanService = scanService;
        _reconExecutor = reconExecutor;
        _logger = logger;
        _highOrderImage = _HighOrderImageStream();
        _highOrderAccuImages = _HighOrderAccuImages();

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

    private IObservable<IObservable<(Guid, BmdAndCompositionImage)>> _HighOrderImageStream()
    {
        // this stream needs to be hot, because it will be subscribed many times, we do not want start from the beginning
        return _scanService.OneRowRawImageDataStream()
            .Window(_scanService.ScanResultEvents())
            .Select(rowDatas =>
            {
                return rowDatas.SelectMany(rowData =>
                {
                    var (oneRowData, ((reconId, result), scanParam)) = rowData;
                    // if this row data result is not successful, then do not do recon
                    if (result.Code != 0)
                    {
                        return Observable.Empty<(Guid, BmdAndCompositionImage)>();
                    }

                    return Observable.FromAsync(async () => await _reconExecutor.DoRecon(oneRowData, reconId, new ScanContext
                        {
                            ScanParam = scanParam,
                            RowScanResult = result
                        }))
                        .Select(img => (reconId, img))
                        .Catch((Exception e) =>
                        {
                            _logger.LogError("Recon failed with exception: {E}", e.ToString());
                            return Observable.Empty<(Guid, BmdAndCompositionImage)>();
                        });
                }).Publish().RefCount();
            })
            .Publish().RefCount();
    }

    public IObservable<(Guid, BmdAndCompositionImage)> OneRowBmdImageStream()
    {
        return _highOrderImage.Merge();
    }

    // private ReconImage MergeBmdImage(ReconImage pre, ReconImage curr)
    // {
    //     var preAffine = pre.ImageMeta.Affine;
    //     var currAffine = curr.ImageMeta.Affine;
    //
    //     var preShape = pre.ImageMeta.Shape;
    //     var currShape = curr.ImageMeta.Shape;
    //     
    //     var newMeta = new IStorage.Image.ImageMeta(
    //         curr.ImageMeta.Image,
    //         currAffine with
    //         {
    //             M33 = preAffine.M33 + currAffine.M33,
    //             M34 = preAffine.M34 + currAffine.M33 / 2,
    //             M41 = 0,
    //             M42 = 0,
    //             M43 = 0,
    //             M44 = 1
    //         },
    //         new ImageSchema.ImageShape
    //         {
    //             Id = curr.ImageMeta.Image.Id,
    //             X = currShape.X,
    //             Y = currShape.Y,
    //             Z = (ushort)(preShape.Z + currShape.Z)
    //         }
    //     );
    //
    //     var newData = new short[pre.ImageData.Length + curr.ImageData.Length];
    //     Buffer.BlockCopy(pre.ImageData, 0, newData, 0, pre.ImageData.Length * sizeof(short));
    //     Buffer.BlockCopy(curr.ImageData, 0, newData, pre.ImageData.Length * sizeof(short), curr.ImageData.Length * sizeof(short));
    //     //
    //     // pre.ImageData.CopyTo(newData, 0);
    //     // curr.ImageData.CopyTo(newData, pre.ImageData.Length);
    //
    //     return new ReconImage
    //     {
    //         ImageMeta = newMeta,
    //         ImageData = newData
    //     };
    // }
    //
    // private BmdAndCompositionImage MergeDoubleEnergyImage(BmdAndCompositionImage pre, BmdAndCompositionImage curr)
    // {
    //     return new BmdAndCompositionImage
    //     {
    //         ScanId = curr.ScanId,
    //         BmdImage = MergeBmdImage(pre.BmdImage, curr.BmdImage),
    //         CompositionImage = MergeBmdImage(pre.CompositionImage, curr.CompositionImage)
    //     };
    // }

    private ReconImage MakeEmptyBmdImage()
    {
        return new ReconImage
        {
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
            ImageData = Array.Empty<short>()
        };
    }

    private BmdAndCompositionImage MakeEmptyDoubleEnergyImage()
    {
        return new BmdAndCompositionImage
        {
            ScanId = Guid.Empty,
            BmdImage = MakeEmptyBmdImage(),
            CompositionImage = MakeEmptyBmdImage()
        };
    }

    private IObservable<IObservable<BmdAndCompositionImage>> _HighOrderAccuImages()
    {
        return _highOrderImage
            .Select(imgs =>
            {
                // append new row image to make new image
                return imgs
                    .Select((tuple => tuple.Item2))
                    .Scan(MakeEmptyDoubleEnergyImage(), _reconExecutor.MergeNewRowImage);
            })
            .Replay(1)
            .RefCount();
    }

    public IObservable<BmdAndCompositionImage> AccumulatedBmdImageStream()
    {
        return _highOrderAccuImages
            .Merge()  // this has to be merge, can not use switch, or no image will get
            .GroupBy(m => m.ScanId)  // using group-by and switch to let old scan recon get released
            .Switch()
            .Publish().RefCount();
    }

    public IObservable<BmdAndCompositionImage> BmdImageStream()
    {
        return _highOrderAccuImages
            .Select(images => images.LastAsync())
            .Merge()
            .GroupBy(m => m.ScanId)
            .Switch()
            .Publish().RefCount();
    }
}