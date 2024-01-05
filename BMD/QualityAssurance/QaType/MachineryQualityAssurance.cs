namespace BMD.QualityAssurance.QaType;

public record MachineryQaProgress: IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.Machinery.ToString();
    public int StopXRayProgress { get; init; }
    public int XMoveProgress { get; init; }
    public int YMoveProgress { get; init; }
}

public class MachineryQualityAssurance:IQaOperation
{
    public async IAsyncEnumerable<IQaProgress> DoQa(Guid QaId)
    {
        await Task.Delay(TimeSpan.FromSeconds(1));
        yield return new MachineryQaProgress
        {
            QaId = QaId,
            StopXRayProgress = 100,
            XMoveProgress = 100,
            YMoveProgress = 100
        };
    }

    public async Task StopQa(Guid qaId)
    {
        throw new NotImplementedException();
    }
}