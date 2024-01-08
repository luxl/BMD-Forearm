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
    public string State { get; init; } = QaState.WaitingStart.ToString();

    public IQaProgress? QaProgress { get; init; }
}

public record DoingQaState : IQaState
{
    public Guid QaId { get; init; }
    public string State { get; init; } = QaState.DoingQa.ToString();
    public required IQaProgress QaProgress { get; init; }
}

public record QaFailedState : IQaState
{
    public Guid QaId { get; init; }
    public string State { get; init; } = QaState.QaFailed.ToString();
    public IQaProgress? QaProgress { get; init; }
    public string ErrMsg { get; init; }
}

public record QaSucceedState : IQaState
{
    public Guid QaId { get; init; }
    public string State { get; init; } = QaState.QaSucceed.ToString();
    public required IQaProgress QaProgress { get; init; }
}