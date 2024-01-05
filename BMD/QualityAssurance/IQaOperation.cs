namespace BMD.QualityAssurance;

public interface IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind { get; }
}

public interface IQaState
{
    public Guid QaId { get; init; }
    public string State { get; }
    public IQaProgress QaProgress { get; init; }
}

public interface IQaOperation
{
    public IAsyncEnumerable<IQaProgress> DoQa(Guid qaId);
    public Task StopQa(Guid qaId);
}

public interface IQaService
{
    public Task StartQa(Guid qaId);
    public Task StopQa(Guid qaId);
    public IObservable<IQaState> QaStateStream();
}