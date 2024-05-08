using BMD.DeviceControl;
using System.Reactive.Linq;
using BMDControlClient;
using DataModel;
using LinqToDB;

namespace BMD.QualityAssurance.QaType;

public record XRayQaProgress : IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind { get; init; } = QaKindTypes.XRay.ToString();
    public int Total { get; init; }
    public int TubeStateProgress { get; init; }
    public int DetectorStateProgress { get; init; }
}

public class XRayQualityAssurance(FullBodyDeviceControl fullBodyDeviceControl, IServiceScopeFactory serviceScopeFactory) : IQaOperation
{
    public IObservable<IQaProgress> DoQa(Guid qaId)
    {
        using (var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>())
        {
            db.QualityAssurance.QualityAssurances.Update(v => new QualityAssuranceSchema.QualityAssurance
            {
                Id = v.Id,
                State = QaKindTypes.XRay.ToString(),
                StartDate = v.StartDate
            });
        }
        
        const int totalStep = 2;
        var step1 = Observable
            .Interval(TimeSpan.FromMicroseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new XRayQaProgress
            {
                QaId = qaId,
                Total = v / totalStep,
                TubeStateProgress = v,
                DetectorStateProgress = 0
            })
            .TakeUntil(Observable.FromAsync(CheckDetector))
            .Append(new XRayQaProgress
            {
                QaId = qaId,
                Total = 100 / totalStep,
                TubeStateProgress = 100,
                DetectorStateProgress = 0
            });

        var step2 = Observable
            .Interval(TimeSpan.FromMicroseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new XRayQaProgress
            {
                QaId = qaId,
                Total = (100 + v) / totalStep,
                TubeStateProgress = 100,
                DetectorStateProgress = v
            })
            .TakeUntil(Observable.FromAsync(CheckDetector))
            .Append(new XRayQaProgress
            {
                QaId = qaId,
                Total = 200 / totalStep,
                TubeStateProgress = 100,
                DetectorStateProgress = 100
            });

        return step1.Concat(step2).Publish().RefCount();
    }

    public async Task StopQa(Guid qaId)
    {
        Console.WriteLine("x-ray QA stop...");
        await fullBodyDeviceControl.SetLaserPower(false);
    }

    private async Task CheckTube()
    {
        // turn of tube power
        var r = await fullBodyDeviceControl.SetTubePower(new PowerControl { IsOn = true });
        if (!r.IsSucceed())
        {
            throw new Exception("Failed to turn on tube power");
        }
        var s = await fullBodyDeviceControl.GetDeviceStatus(new CancellationToken());
        if (s.Tube.State != "ok")
        {
            throw new Exception("Tube state is not ok");
        }
    }

    private async Task CheckDetector()
    {
        await Task.Delay(TimeSpan.FromSeconds(2));
        var s = await fullBodyDeviceControl.GetDeviceStatus(new CancellationToken());
    }
}