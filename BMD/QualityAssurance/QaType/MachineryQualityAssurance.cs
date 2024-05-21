using System.Reactive.Linq;
using BMD.DeviceControl;
using BMDControlClient;
using DataModel;
using LinqToDB;

namespace BMD.QualityAssurance.QaType;

public record MachineryQaProgress : IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind { get; init; } = QaKindTypes.Machinery.ToString();
    public int Total { get; init; }
    public int StopXRayProgress { get; init; }
    public int XMoveProgress { get; init; }
    public int YMoveProgress { get; init; }
}

public class MachineryQualityAssurance(FullBodyDeviceControl fullBodyDeviceControl, IServiceScopeFactory serviceScopeFactory) : IQaOperation
{
    public IObservable<IQaProgress> DoQa(Guid qaId)
    {
        using (var db = serviceScopeFactory.CreateScope().ServiceProvider.GetRequiredService<BmdDb>())
        {
            db.QualityAssurance.QualityAssurances.Update(v => new QualityAssuranceSchema.QualityAssurance
            {
                Id = v.Id,
                State = QaKindTypes.Machinery.ToString(),
                StartDate = v.StartDate
            });
        }
        
        const int totalStepCount = 3;
        var step1 = Observable
            .Interval(TimeSpan.FromMilliseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new MachineryQaProgress
            {
                QaId = qaId,
                Total = v / totalStepCount,
                StopXRayProgress = v,
                XMoveProgress = 0,
                YMoveProgress = 0
            })
            .TakeUntil(Observable.FromAsync(XRayStop))
            .Delay(TimeSpan.FromMilliseconds(100))
            .Append(new MachineryQaProgress
            {
                QaId = qaId,
                Total = 100 / totalStepCount,
                StopXRayProgress = 100,
                XMoveProgress = 0,
                YMoveProgress = 0
            });

        var step2 = Observable
            .Interval(TimeSpan.FromMilliseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Select(v => new MachineryQaProgress
            {
                QaId = qaId,
                Total = (100 + v) / totalStepCount,
                StopXRayProgress = 100,
                XMoveProgress = v,
                YMoveProgress = 0
            })
            .TakeUntil(Observable.FromAsync(XMoveTest))
            .Delay(TimeSpan.FromMilliseconds(100))
            .Append(new MachineryQaProgress
            {
                QaId = qaId,
                Total = 200 / totalStepCount,
                StopXRayProgress = 100,
                XMoveProgress = 100,
                YMoveProgress = 0
            });

        var step3 = Observable
            .Interval(TimeSpan.FromMilliseconds(50))
            .Select(v => v >= 99 ? 99 : (int)v)
            .Delay(TimeSpan.FromMilliseconds(100))
            .Select(v => new MachineryQaProgress
            {
                QaId = qaId,
                Total = (200 + v) / totalStepCount,
                StopXRayProgress = 100,
                XMoveProgress = 100,
                YMoveProgress = v
            })
            .TakeUntil(Observable.FromAsync(YMoveTest))
            .Append(new MachineryQaProgress
            {
                QaId = qaId,
                Total = 300 / totalStepCount,
                StopXRayProgress = 100,
                XMoveProgress = 100,
                YMoveProgress = 100
            });

        return step1.Concat(step2.Concat(step3)).Publish().RefCount();
    }

    public async Task StopQa(Guid qaId)
    {
        Console.WriteLine("machinery QA stop...");
        await fullBodyDeviceControl.SetLaserPower(false);
    }

    private async Task XRayStop()
    {
        await fullBodyDeviceControl.StopExposure(new StopExposureReq());
    }

    private async Task XMoveTest()
    {
        var status = await fullBodyDeviceControl.GetDeviceStatus(null);
        if (!status.Arm.IsResetOk)
        {
            await fullBodyDeviceControl.ResetScanArm();
        }
    }

    private async Task YMoveTest()
    {
        var status = await fullBodyDeviceControl.GetDeviceStatus(null);
        if (!status.Table.IsResetOk)
        {
            await fullBodyDeviceControl.ResetScanTable();
        }
    }
}