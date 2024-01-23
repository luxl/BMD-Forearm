using BMD.DeviceControl;
using System.Reactive.Linq;
using DataModel;
using LinqToDB;

namespace BMD.QualityAssurance.QaType;

public record BaseQaProgress : IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind { get; init; } = QaKindTypes.Base.ToString();
    public int Total { get; init; }
    public int DbCheckProgress { get; init; }
    public int ScannerCheckProgress { get; init; }
    public int QaModelCheckProgress { get; init; }
}

public class BaseQualityAssurance(FullBodyDeviceControl fullBodyDeviceControl, IServiceScopeFactory serviceScopeFactory) : IQaOperation
{
    public IObservable<IQaProgress> DoQa(Guid qaId)
    {
        // create QA record in DB first
        using (var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>())
        {
            db.QualityAssurance.QualityAssurances.Insert(() => new QualityAssuranceSchema.QualityAssurance
            {
                Id = qaId,
                State = QaKindTypes.Base.ToString(),
                StartDate = DateTime.Now
            });
        }
        
        const int totalStepCount = 3;
        var step1 = Observable
            .Interval(TimeSpan.FromMilliseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new BaseQaProgress
            {
                QaId = qaId,
                Total = v / totalStepCount,
                DbCheckProgress = v,
                ScannerCheckProgress = 0,
                QaModelCheckProgress = 0
            })
            .TakeUntil(Observable.FromAsync(CheckDb))
            .Delay(TimeSpan.FromMilliseconds(100))
            .Append(new BaseQaProgress
            {
                QaId = qaId,
                Total = 100 / totalStepCount,
                DbCheckProgress = 100,
                ScannerCheckProgress = 0,
                QaModelCheckProgress = 0
            });

        var step2 = Observable
            .Interval(TimeSpan.FromMilliseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new BaseQaProgress
            {
                QaId = qaId,
                Total = (100 + v) / totalStepCount,
                DbCheckProgress = 100,
                ScannerCheckProgress = v,
                QaModelCheckProgress = 0
            })
            .TakeUntil(Observable.FromAsync(ScannerSelfCheck))
            .Delay(TimeSpan.FromMilliseconds(100))
            .Append(new BaseQaProgress
            {
                QaId = qaId,
                Total = 200 / totalStepCount,
                DbCheckProgress = 100,
                ScannerCheckProgress = 100,
                QaModelCheckProgress = 0
            });

        var step3 = Observable
            .Interval(TimeSpan.FromMilliseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new BaseQaProgress
            {
                QaId = qaId,
                Total = (200 + v) / totalStepCount,
                DbCheckProgress = 100,
                ScannerCheckProgress = 100,
                QaModelCheckProgress = v
            })
            .TakeUntil(Observable.FromAsync(ScannerSelfCheck))
            .Delay(TimeSpan.FromMilliseconds(100))
            .Append(new BaseQaProgress
            {
                QaId = qaId,
                Total = 300 / totalStepCount,
                DbCheckProgress = 100,
                ScannerCheckProgress = 100,
                QaModelCheckProgress = 100
            });

        return step1.Concat(step2).Concat(step3).Publish().RefCount();
    }

    public async Task StopQa(Guid qaId)
    {
        // stop current work
        Console.WriteLine("base QA stop...");
        await fullBodyDeviceControl.SetLaserPower(false);
    }

    private async Task CheckDb()
    {
        await Task.Delay(TimeSpan.FromMilliseconds(1000));
    }

    private async Task ScannerSelfCheck()
    {
        await Task.Delay(TimeSpan.FromMilliseconds(1000));
    }

    private async Task QaModelFind()
    {
        // todo: disable keypad
        await Task.Delay(TimeSpan.FromMilliseconds(5000));
    }
}