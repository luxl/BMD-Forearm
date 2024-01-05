using System.Reactive.Linq;
using System.Reactive.Subjects;
using BMD.DeviceControl;
using BMD.QualityAssurance.QaType;

namespace BMD.QualityAssurance;

public class FullBodyQaService(FullBodyDeviceControl deviceControl): IQaService
{
    private readonly Subject<Guid> _startQaEvents = new ();
    private readonly Subject<Guid> _stopQaEvents = new();
    private readonly BehaviorSubject<IQaState> _qaState = new(new WaitingStartState());
    
    
    public async Task StartQa(Guid qaId)
    {
        _startQaEvents.OnNext(qaId);
    }

    public async Task StopQa(Guid qaId)
    {
        _stopQaEvents.OnNext(qaId);
    }

    private IObservable<IQaState> QaProgress(IQaOperation qa, Guid qaId)
    {
        return qa.DoQa(qaId).ToObservable().Select(v => new DoingQaState
        {
            QaId = qaId,
            QaProgress = v
        } as IQaState).Catch((Exception e) =>
        {
            return Observable.FromAsync(async () =>
            {
                await qa.StopQa(qaId);
                return new QaFailedState();
            });
        });
    }

    private IObservable<IQaState> _QaStateStream()
    {
        // return _startQaEvents.Select(qaId =>
        // {
        //     var baseQa = QaProgress(new BaseQualityAssurance(deviceControl), qaId);
        //     var machineryQa = QaProgress(new MachineryQualityAssurance(), qaId);
        //     var xRayQa = QaProgress(new XRayQualityAssurance(deviceControl), qaId);
        //     var caliQa = QaProgress(new CalibrationQualityAssurance(), qaId);
        //     var modelQa = QaProgress(new ModelQualityAssurance(), qaId);
        //     baseQa.TakeLast(1).
        // });
        throw new NotImplementedException();
    }

    public IObservable<IQaState> QaStateStream()
    {
        return _qaState;
    }
}