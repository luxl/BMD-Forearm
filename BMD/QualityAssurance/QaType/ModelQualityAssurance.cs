namespace BMD.QualityAssurance.QaType;

public record ModelQaProgress: IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.Model.ToString();
    public int BmdProgress { get; init; }
    public int BmcProgress { get; init; }
    public int AreaProgress { get; init; }
    public int EdgeProgress { get; init; }
}

public class ModelQualityAssurance: IQaOperation
{
    public async IAsyncEnumerable<IQaProgress> DoQa(Guid QaId)
    {
        await Task.Delay(TimeSpan.FromSeconds(1));
        yield return new ModelQaProgress
        {
            QaId = QaId,
            BmdProgress = 100,
            BmcProgress = 100,
            AreaProgress = 100,
            EdgeProgress = 100
        };
    }

    public async Task StopQa(Guid qaId)
    {
        throw new NotImplementedException();
    }
}