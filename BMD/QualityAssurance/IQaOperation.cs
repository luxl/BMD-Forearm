namespace BMD.QualityAssurance;

public interface IQaState
{
    public Guid QaId { get; init; }
    public string Kind { get; }
}

public interface IQaOperation
{
    public IAsyncEnumerable<IQaState> DoQa(Guid QaId);
}