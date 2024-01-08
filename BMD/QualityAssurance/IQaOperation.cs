using BMD.QualityAssurance.QaType;
using BMD.SignalRHub;
using MessagePack;

namespace BMD.QualityAssurance;

[Union(10, typeof(BaseQaProgress))]
[Union(11, typeof(MachineryQaProgress))]
[Union(12, typeof(XRayQaProgress))]
[Union(13, typeof(CalibrationQaProgress))]
[Union(14, typeof(ModelQaProgress))]
public interface IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind { get; init; }
    public int Total { get; init; }
}

[SignalRSubject("qa-state")]
[Union(0, typeof(WaitingStartState))]
[Union(1, typeof(DoingQaState))]
[Union(2, typeof(QaFailedState))]
[Union(3, typeof(QaSucceedState))]
public interface IQaState
{
    public Guid QaId { get; init; }
    public string State { get; init; }
    public IQaProgress QaProgress { get; init; }
}

public interface IQaOperation
{
    public IObservable<IQaProgress> DoQa(Guid qaId);
    public Task StopQa(Guid qaId);
}

public interface IQaService
{
    public Task StartQa(Guid qaId);
    public Task StopQa(Guid qaId);
    public IObservable<IQaState> QaStateStream();
}

public interface IQaStatePusher
{
    public Task PushState(IQaState state);
}