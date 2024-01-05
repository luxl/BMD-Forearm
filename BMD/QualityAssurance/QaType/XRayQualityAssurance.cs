namespace BMD.QualityAssurance.QaType;

public record XRayQaState: IQaState
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.XRay.ToString();
    public int TubeStateProgress { get; init; }
    public int DetectorStateProgress { get; init; }
}

public class XRayQualityAssurance:IQaOperation
{
    public async IAsyncEnumerable<IQaState> DoQa(Guid QaId)
    {
        await Task.Delay(TimeSpan.FromSeconds(1));
        yield return new XRayQaState
        {
            QaId = QaId,
            TubeStateProgress = 100,
            DetectorStateProgress = 100
        };
    }
}