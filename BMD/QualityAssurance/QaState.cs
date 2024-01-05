namespace BMD.QualityAssurance;

public enum QaState
{
    WaitingStart,
    DoingQa,
    QaFailed,
    QaSucceed
}

public record WaitingStartState : IQaState
{
    public Guid QaId { get; init; }
    public string State => QaState.WaitingStart.ToString();
    public IQaProgress QaProgress { get; init; }
}

public record DoingQaState : IQaState
{
    public Guid QaId { get; init; }
    public string State => QaState.DoingQa.ToString();
    public IQaProgress QaProgress { get; init; }
}

public record QaFailedState : IQaState
{
    public Guid QaId { get; init; }
    public string State => QaState.QaFailed.ToString();
    public IQaProgress QaProgress { get; init; }
    public string ErrMsg { get; init; }
}

public record QaSucceedState : IQaState
{
    public Guid QaId { get; init; }
    public string State => QaState.QaSucceed.ToString();
    public IQaProgress QaProgress { get; init; }
}