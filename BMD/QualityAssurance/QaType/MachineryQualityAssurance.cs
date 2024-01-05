namespace BMD.QualityAssurance.QaType;

public record MachineryQaState: IQaState
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.Machinery.ToString();
    public int StopXRayProgress { get; init; }
    public int XMoveProgress { get; init; }
    public int YMoveProgress { get; init; }
}

public class MachineryQualityAssurance:IQaOperation
{
    public async IAsyncEnumerable<IQaState> DoQa(Guid QaId)
    {
        await Task.Delay(TimeSpan.FromSeconds(1));
        yield return new MachineryQaState
        {
            QaId = QaId,
            StopXRayProgress = 100,
            XMoveProgress = 100,
            YMoveProgress = 100
        };
    }
}