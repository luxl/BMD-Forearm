using System.Reactive.Linq;

namespace BMD.QualityAssurance.QaType;

public record ModelResult
{
    public double Bmd { get; init; }
    public double Bmc { get; init; }
    public double Area { get; init; }
    public bool Edge { get; init; }
}

public record ModelQaProgress: IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind { get; init; } = QaKindTypes.Model.ToString();
    public int Total { get; init; }
    public int BmdProgress { get; init; }
    public int BmcProgress { get; init; }
    public int AreaProgress { get; init; }
    public int EdgeProgress { get; init; }
}

public class ModelQualityAssurance: IQaOperation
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
        var calc = Observable.FromAsync(CalcModel)
            .Select(v =>
            {
                Console.WriteLine("model done");
                return new ModelQaProgress
                {
                    QaId = qaId,
                    Total = 100,
                    BmdProgress = 0,
                    BmcProgress = 0,
                    AreaProgress = 0,
                    EdgeProgress = 0
                };
            }).PublishLast().RefCount();
        return timer.TakeUntil(calc).Concat(calc.TakeLast(1)).Do(v => Console.WriteLine(v.Total));
    }

    public async Task StopQa(Guid qaId)
    {
        await _tokenSource.CancelAsync();
    }

    private async Task<ModelResult> CalcModel()
    {
        await Task.Delay(TimeSpan.FromMilliseconds(5000), _tokenSource.Token);
        return new ModelResult
        {
            Bmd = 5,
            Bmc = 5,
            Area = 5,
            Edge = true
        };
    }
}