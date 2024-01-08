using System.Reactive.Linq;

namespace BMD.QualityAssurance.QaType;

public record CalibrationResult
{
    public double HighBmd { get; init; }
    public double MidBmd { get; init; }
    public double LowBmd { get; init; }
    public double TsuMus { get; init; }
    public double Tsu { get; init; }
    public double TsuFat { get; init; }
    public bool Trend { get; init; }
}

public record CalibrationQaProgress: IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind { get; init; } = QaKindTypes.Calibration.ToString();
    public int Total { get; init; }
    public int HighBmdProgress { get; init; }
    public int MidBmdProgress { get; init; }
    public int LowBmdProgress { get; init; }
    public int TsuMusProgress { get; init; }  // 组织肌肉比
    public int TsuProgress { get; init; }  // 组织
    public int TsuFatProgress { get; init; }  // 组织脂肪比
    public int TrendProgress { get; init; } // 趋势分析
}

public class CalibrationQualityAssurance: IQaOperation
{

    private readonly CancellationTokenSource _tokenSource = new();
    public  IObservable<IQaProgress> DoQa(Guid qaId)
    {
        var timer = Observable
            .Interval(TimeSpan.FromMilliseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new CalibrationQaProgress
            {
                QaId = qaId,
                Total = v,
                HighBmdProgress = 0,
                MidBmdProgress = 0,
                LowBmdProgress = 0,
                TsuMusProgress = 0,
                TsuProgress = 0,
                TsuFatProgress = 0,
                TrendProgress = 0
            });

        var cali = Observable.FromAsync(Calibration)
            .Select(v =>
            {
                Console.WriteLine("cali done");
                return new CalibrationQaProgress
                {
                    QaId = qaId,
                    Total = 100,
                    HighBmdProgress = 100,
                    MidBmdProgress = 100,
                    LowBmdProgress = 100,
                    TsuMusProgress = 100,
                    TsuProgress = 100,
                    TsuFatProgress = 100,
                    TrendProgress = 100
                };
            }).PublishLast().RefCount();

        return timer.TakeUntil(cali).Concat(cali).Do(v => Console.WriteLine(v.Total));
    }

    public async Task StopQa(Guid qaId)
    {
        await _tokenSource.CancelAsync();
    }

    private async Task<CalibrationResult> Calibration()
    {
        await Task.Delay(TimeSpan.FromMilliseconds(2000), _tokenSource.Token);
        return new CalibrationResult
        {
            HighBmd = 100,
            MidBmd = 50,
            LowBmd = 25,
            TsuMus = 100,
            Tsu = 100,
            TsuFat = 100,
            Trend = true
        };
    }
}