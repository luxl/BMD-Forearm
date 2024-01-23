using System.Reactive.Linq;
using BMD.Analysis;
using BMD.DeviceControl;
using BMD.Recon;
using DataModel;
using HQLCache;
using LinqToDB;
using Newtonsoft.Json;

namespace BMD.QualityAssurance.QaType;

public record ModelResult
{
    public required CalibrationResult Result { get; init; }
    public required BmdAndCompositionImage DoubleEnergyImage { get; init; }
    public required ImageMask ImageMask { get; init; }
}

public record ModelQaProgress : IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind { get; init; } = QaKindTypes.Model.ToString();
    public int Total { get; init; }
    public int BmdProgress { get; init; }
    public int BmcProgress { get; init; }
    public int AreaProgress { get; init; }
    public int EdgeProgress { get; init; }
    public ModelResult? ModelResult { get; init; }
}

public class ModelQualityAssurance(FullBodyDeviceControl fullBodyDeviceControl, IServiceScopeFactory serviceScopeFactory, LRUCache<Guid, BmdAndCompositionImage> imageCache, 
    LRUCache<Guid, ImageMask> maskCache) : IQaOperation
{
    private readonly CancellationTokenSource _tokenSource = new();

    public IObservable<IQaProgress> DoQa(Guid qaId)
    {
        var timer = Observable
            .Interval(TimeSpan.FromMilliseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new ModelQaProgress
            {
                QaId = qaId,
                Total = v,
                BmdProgress = 0,
                BmcProgress = 0,
                AreaProgress = 0,
                EdgeProgress = 0,
            });
        var calc = Observable.FromAsync(async () => await CalcModel(qaId))
            .Select(v =>
            {
                Console.WriteLine($"get QA model result: {v.Result}, {v.DoubleEnergyImage.BmdImage.ImageMinMax}");
                return new ModelQaProgress
                {
                    QaId = qaId,
                    Total = 100,
                    BmdProgress = 100,
                    BmcProgress = 100,
                    AreaProgress = 100,
                    EdgeProgress = 100,
                    ModelResult = v
                };
            }).PublishLast().RefCount();
        return timer.TakeUntil(calc).Concat(calc).Publish().RefCount();
    }

    public async Task StopQa(Guid qaId)
    {
        await fullBodyDeviceControl.SetLaserPower(false);
        await _tokenSource.CancelAsync();
    }

    private async Task<ModelResult> CalcModel(Guid qaId)
    {
        await using var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
        var result = await db.QualityAssurance.Results.Where(v => v.Id == qaId).Select(v => v.Result_).SingleAsync();
        var r = JsonConvert.DeserializeObject<CalibrationResult>(result);
        
        await Task.Delay(TimeSpan.FromMilliseconds(2000), _tokenSource.Token);
        return new ModelResult
        {
            Result = r!,
            DoubleEnergyImage = imageCache.Get(qaId).Value,
            ImageMask = maskCache.Get(qaId).Value
        };
    }
}