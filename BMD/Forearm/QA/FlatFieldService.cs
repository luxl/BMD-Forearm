using System.Reactive.Linq;
using System.Reactive.Subjects;
using System.Runtime.InteropServices;
using BMD.Forearm.Scan;
using BMD.SignalRHub;
using DataModel;
using LinqToDB;
using ImageMagick;

namespace BMD.Forearm.QA;

[SignalRSubject("FlatFieldScanState")]
public abstract record FlatFieldScanStateBase
{
    public string Kind { get; init; } = "FlatFieldScanStateBase";
    public required Guid ScanId { get; init; }
    public int Progress { get; init; }
    public virtual bool IsBusy() => false;
}

[SignalRSubject("FlatFieldScanState")]
public record FlatFieldIdleState : FlatFieldScanStateBase
{
    public new string Kind { get; init; } = "FlatFieldIdleState";
}

[SignalRSubject("FlatFieldScanState")]
public record DarkFieldScanState : FlatFieldScanStateBase
{
    public new string Kind { get; init; } = "DarkFieldScanState";
    public override bool IsBusy() => true;
}

[SignalRSubject("FlatFieldScanState")]
public record DarkFieldScanDoneState : FlatFieldScanStateBase
{
    public new string Kind { get; init; } = "DarkFieldScanDoneState";
}

[SignalRSubject("FlatFieldScanState")]
public record LightFieldScanState : FlatFieldScanStateBase
{
    public new string Kind { get; init; } = "LightFieldScanState";
    public override bool IsBusy() => true;
}

[SignalRSubject("FlatFieldScanState")]
public record FlatFieldFinishedState : FlatFieldScanStateBase
{
    public new string Kind { get; init; } = "FlatFieldFinishedState";
}

[SignalRSubject("FlatFieldScanState")]
public record FlatFieldScanErrorState : FlatFieldScanStateBase
{
    public new string Kind { get; init; } = "FlatFieldScanErrorState";
    public string ErrorMessage { get; init; }
}

public class FlatFieldService
{
    private readonly IConfiguration _configuration;
    private readonly IServiceProvider _serviceProvider;
    private readonly DeviceClient deviceClient;
    private readonly EventNotificator _notificator;
    private readonly ILogger<FlatFieldService> _logger;
    private readonly Subject<Guid> _startFlatFieldScanSubject = new();
    private readonly Subject<Guid> _stopFlatFieldScanSubject = new();
    
    public FlatFieldScanStateBase CurrentState { get; private set; } = new FlatFieldIdleState
    {
        ScanId = Guid.Empty,
    };

    public FlatFieldService(DeviceClient deviceClient, EventNotificator notificator, IServiceProvider serviceProvider, IConfiguration configuration, ILogger<FlatFieldService> logger)
    {
        this.deviceClient = deviceClient;
        _notificator = notificator;
        _serviceProvider = serviceProvider;
        _logger = logger;
        _configuration = configuration;
        FlatFieldScanState().Subscribe(s =>
        {
            CurrentState = s;
            _notificator.Notify(s).Wait();
        });
    }

    public async Task StartFlatFieldScan(Guid scanId, CancellationToken cancellationToken)
    {
        if (CurrentState.IsBusy())
        {
            throw new Exception("Flat field scan is busy");
        }
        _startFlatFieldScanSubject.OnNext(scanId);
    }
    
    public async Task StopFlatFieldScan(Guid scanId, CancellationToken cancellationToken)
    {
        _stopFlatFieldScanSubject.OnNext(scanId);
    }

    public async Task ResetToDefaultFieldScanData()
    {
        using var scope = _serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        await FlatFieldDataManager.ResetToDefaultFlatFieldData(db);
    }

    public IObservable<FlatFieldScanStateBase> FlatFieldScanState()
    {
        var lowEnergyInterestedFrames = _configuration.GetSection("InterestedFrames").GetSection("Low").Get<int[]>()!;
        var highEnergyInterestedFrames = _configuration.GetSection("InterestedFrames").GetSection("High").Get<int[]>()!;
        var interestedFrames = lowEnergyInterestedFrames.Concat(highEnergyInterestedFrames).ToArray();

        _logger.LogInformation($"interested frames: {String.Join(", ", lowEnergyInterestedFrames)}; {String.Join(", ", highEnergyInterestedFrames)}");
        var r = _startFlatFieldScanSubject.Select(id =>
        {
            var darkScanProgress = Observable.Interval(TimeSpan.FromSeconds(1)).Select(i => i switch
            {
                < 50 => (int)i,
                _ => 50
            }).Do(Console.WriteLine).Select(i => new DarkFieldScanState
            {
                ScanId = id,
                Progress = i
            } as FlatFieldScanStateBase);
            var darkScan = Observable.FromAsync(async c =>
            {
                _logger.LogInformation("do dark scan");
                var scanParam = DetectorInit.DefaultParam(id, _configuration) with { IsEnableTube = false, TubePayload = new TubePayload
                    {
                        EnergyLowKV = 40,
                        EnergyHighKV = 70,
                        EnergyLowExplosureTime = TimeSpan.FromSeconds(3),
                        EnergyHighExplosureTime = TimeSpan.FromSeconds(5),
                        EnergySwitchTime = TimeSpan.Zero,
                        EnergyLowElectricCurrentMA = 0.45,
                        EnergyHighElectricCurrentMA = 0.25
                    }
                };
                try
                {
                    var scanResult = await deviceClient.DoDetect(scanParam, c);
                    _logger.LogInformation("get dark scan result");
                    // calculate dark field
                    var mergeImage = MergeImageTool.MergeImageToFloatForUInt8(scanResult.Image.Shape.X,
                        scanResult.Image.Shape.Y, scanResult.Image.Data);
                    // delete raw data

                    // save dark field
                    using var scope = _serviceProvider.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                    await FlatFieldDataManager.InsertFlatFieldScanResult(db, id, mergeImage, null, null);
                    _logger.LogInformation("dark scan done");
                    
                    // write to disk
                    var darkPath = Path.Join(Path.GetTempPath(), "dark.data");
                    await File.WriteAllBytesAsync(darkPath, mergeImage, c);

                    return new DarkFieldScanDoneState
                    {
                        ScanId = id,
                        Progress = 50
                    } as FlatFieldScanStateBase;
                }
                catch (Exception e)
                {
                    _logger.LogError(e, "dark scan error");
                    return new FlatFieldScanErrorState
                    {
                        ScanId = id,
                        Progress = 0,
                        ErrorMessage = e.Message
                    };
                }

            });
            var darkAcq = darkScanProgress.TakeUntil(darkScan);

            var lightScanProgress = Observable.Interval(TimeSpan.FromMilliseconds(100)).Select(i => i switch
            {
                < 50 => (int)i + 50,
                _ => 99
            }).Select(i => new LightFieldScanState
            {
                ScanId = id,
                Progress = i
            } as FlatFieldScanStateBase);
            var lightScan = Observable.FromAsync(async c =>
            {
                await deviceClient.RemoveRawData(id, c);
                _logger.LogInformation("do light scan");
                var scanParam = DetectorInit.DefaultParam(id, _configuration) with { IsEnableTube = true, InterestedFrameNumber = interestedFrames};
                var scanResult = await deviceClient.DoDetect(scanParam, c);
                // calculate light field
                 int expectedTotalImages = lowEnergyInterestedFrames.Length + highEnergyInterestedFrames.Length;
                if (scanResult.Image.Data.Length < expectedTotalImages)
                {
                    _logger.LogError($"Expected {expectedTotalImages} interested images, but got only {scanResult.Image.Data.Length}. ScanId: {id}");
                    throw new InvalidOperationException($"Not enough interested images returned from detector. Expected {expectedTotalImages}, got {scanResult.Image.Data.Length}.");
                }

                // 前 lowEnergyInterestedFrames.Length 张是低能图片
                var lowEnergyImages = scanResult.Image.Data.Take(lowEnergyInterestedFrames.Length).ToArray();
                // 后 highEnergyInterestedFrames.Length 张是高能图片 (从低能图片数量的索引开始，取高能图片数量的元素)
                var highEnergyImages = scanResult.Image.Data.Skip(lowEnergyInterestedFrames.Length).Take(highEnergyInterestedFrames.Length).ToArray();


                // calculate light field
                var mergeLowEnergyImage = MergeImageTool.MergeImageToFloatForUInt8(scanResult.Image.Shape.X,
                    scanResult.Image.Shape.Y, lowEnergyImages);
                var mergeHighEnergyImage = MergeImageTool.MergeImageToFloatForUInt8(scanResult.Image.Shape.X,
                    scanResult.Image.Shape.Y, highEnergyImages);
                // delete raw data

                // save light field
                using var scope = _serviceProvider.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                await FlatFieldDataManager.InsertFlatFieldScanResult(db, id, null, mergeLowEnergyImage, mergeHighEnergyImage);
                
                // write to disk
                var lowPath = Path.Join(Path.GetTempPath(), "light_low_energy.data");
                var highPath = Path.Join(Path.GetTempPath(), "light_high_energy.data");
                await File.WriteAllBytesAsync(lowPath, mergeLowEnergyImage, c);
                await File.WriteAllBytesAsync(highPath, mergeHighEnergyImage, c);
                
                // use current flat field data
                await FlatFieldDataManager.SetNewCurrentFlatFieldData(db, id);
                _logger.LogInformation("light scan done");
                
                await deviceClient.RemoveRawData(id, c);

                return new FlatFieldFinishedState
                {
                    ScanId = id,
                    Progress = 100
                };
            });
            var lightAcq = lightScanProgress.TakeUntil(lightScan).Concat(Observable.Return(new FlatFieldFinishedState
            {
                ScanId = id,
                Progress = 100,
            }));

            var stopScan = _stopFlatFieldScanSubject.Select(_ =>
            {
                deviceClient.StopDetect(CancellationToken.None).Wait();
                _logger.LogInformation("stop flat field scan");
                // delete raw data
                
                // use default flat field data
                using var scope = _serviceProvider.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                FlatFieldDataManager.ResetToDefaultFlatFieldData(db).Wait();
                
                return new FlatFieldScanErrorState
                {
                    ScanId = id,
                    ErrorMessage = "User stop the scan"
                };
            });
            return darkAcq.Concat(lightAcq).TakeUntil(stopScan).StartWith(new FlatFieldIdleState
                {
                    ScanId = id,
                    Progress = 0,
                })
                .Catch<FlatFieldScanStateBase, Exception>(e =>
                {
                    try
                    {
                        // delete raw data
                    
                        // use default flat field data
                        using var scope = _serviceProvider.CreateScope();
                        var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                        FlatFieldDataManager.ResetToDefaultFlatFieldData(db).Wait();
                    
                        return Observable.Return(new FlatFieldScanErrorState
                        {
                            ScanId = id,
                            ErrorMessage = e.Message
                        });
                    }
                    catch (Exception exception)
                    {
                        Console.WriteLine(exception);
                        return Observable.Return(new FlatFieldScanErrorState
                        {
                            ScanId = id,
                            ErrorMessage = e.Message
                        });
                    }
                });

        });

        return r.Switch();
    }
}

public static class MergeImageTool
{
    static int index = 0;
    public static byte[] MergeImageToFloatForUInt8(int width, int height, params byte[][] images)
    {

          using (var imageCollection = new MagickImageCollection())
        {
            foreach (var imageBytes in images)
            {
                imageCollection.Add(new MagickImage(imageBytes));
            }

            // 计算平均值
            using (var result = imageCollection.Evaluate(EvaluateOperator.Mean))
            {
                // 将结果图片转换为字节数组
                using (var memoryStream = new MemoryStream())
                {
                    // 输出格式为 JPG
                    result.Write(memoryStream, MagickFormat.Jpeg);
                    return memoryStream.ToArray();
                }
            }
        }
    }
}

