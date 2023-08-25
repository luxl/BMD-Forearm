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
    private readonly IObservable<IObservable<(Guid, DoubleEnergyImage)>> _highOrderImage;
    private readonly IObservable<IObservable<DoubleEnergyImage>> _highOrderAccuImages;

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

    private IObservable<IObservable<(Guid, DoubleEnergyImage)>> _HighOrderImageStream()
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
                        return Observable.Empty<(Guid, DoubleEnergyImage)>();
                    }

                    return Observable.FromAsync(async () => await _reconExecutor.DoRecon(rowData.Item1, reconId, new ScanContext
                        {
                            ScanParam = scanParam,
                            RowScanResult = result
                        }))
                        .Select(img => (reconId, img))
                        .Catch((Exception e) =>
                        {
                            _logger.LogError("Recon failed with exception: {E}", e.ToString());
                            return Observable.Empty<(Guid, DoubleEnergyImage)>();
                        });
                }).Publish().RefCount();
            })
            .Publish().RefCount();
    }

    public IObservable<(Guid, DoubleEnergyImage)> OneRowBmdImageStream()
    {
        return _highOrderImage.Merge();
    }

    private BmdImage MergeBmdImage(BmdImage pre, BmdImage curr)
    {
        var preAffine = pre.ImageMeta.Affine;
        var currAffine = curr.ImageMeta.Affine;

        var preShape = pre.ImageMeta.Shape;
        var currShape = curr.ImageMeta.Shape;
        
        var newMeta = new IStorage.Image.ImageMeta(
            curr.ImageMeta.Image,
            new ImageSchema.ImageAffine
            {
                Id = currAffine.Id,
                M11 = currAffine.M11,
                M12 = currAffine.M12,
                M13 = currAffine.M13,
                M14 = currAffine.M14,
                M21 = currAffine.M21,
                M22 = currAffine.M22,
                M23 = currAffine.M23,
                M24 = currAffine.M24,
                M31 = currAffine.M31,
                M32 = currAffine.M32,
                M33 = preAffine.M33 + currAffine.M33,
                M34 = preAffine.M34 + currAffine.M33 / 2,
                M41 = 0,
                M42 = 0,
                M43 = 0,
                M44 = 1
            },
            new ImageSchema.ImageShape
            {
                Id = curr.ImageMeta.Image.Id,
                X = currShape.X,
                Y = currShape.Y,
                Z = preShape.Z + currShape.Z
            }
        );

        var newData = new short[pre.ImageData.Length + curr.ImageData.Length];
        Buffer.BlockCopy(pre.ImageData, 0, newData, 0, pre.ImageData.Length * sizeof(short));
        Buffer.BlockCopy(curr.ImageData, 0, newData, pre.ImageData.Length * sizeof(short), curr.ImageData.Length * sizeof(short));
        //
        // pre.ImageData.CopyTo(newData, 0);
        // curr.ImageData.CopyTo(newData, pre.ImageData.Length);

        return new BmdImage
        {
            ImageMeta = newMeta,
            ImageData = newData
        };
    }

    private DoubleEnergyImage MergeDoubleEnergyImage(DoubleEnergyImage pre, DoubleEnergyImage curr)
    {
        return new DoubleEnergyImage
        {
            ScanId = curr.ScanId,
            HighEnergyImage = MergeBmdImage(pre.HighEnergyImage, curr.HighEnergyImage),
            LowEnergyImage = MergeBmdImage(pre.LowEnergyImage, curr.LowEnergyImage)
        };
    }

    private BmdImage MakeEmptyBmdImage()
    {
        return new BmdImage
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
                }
            ),
            ImageData = Array.Empty<short>()
        };
    }

    private DoubleEnergyImage MakeEmptyDoubleEnergyImage()
    {
        return new DoubleEnergyImage
        {
            ScanId = Guid.Empty,
            HighEnergyImage = MakeEmptyBmdImage(),
            LowEnergyImage = MakeEmptyBmdImage()
        };
    }

    private IObservable<IObservable<DoubleEnergyImage>> _HighOrderAccuImages()
    {
        return _highOrderImage
            .Select(imgs =>
            {
                // append new row image to make new image
                return imgs
                    .Select((tuple => tuple.Item2))
                    .Scan(MakeEmptyDoubleEnergyImage(), MergeDoubleEnergyImage);
            })
            .Replay(1)
            .RefCount();
    }

    public IObservable<DoubleEnergyImage> AccumulatedBmdImageStream()
    {
        return _highOrderAccuImages
            .Merge()  // this has to be merge, can not use switch, or no image will get
            .GroupBy(m => m.ScanId)  // using group-by and switch to let old scan recon get released
            .Switch()
            .Publish().RefCount();
    }

    public IObservable<DoubleEnergyImage> BmdImageStream()
    {
        return _highOrderAccuImages
            .Select(images => images.LastAsync())
            .Merge()
            .GroupBy(m => m.ScanId)
            .Switch()
            .Publish().RefCount();
    }
}