using BMD.DeviceControl;

namespace BMD.QualityAssurance.QaType;

public record XRayQaProgress: IQaProgress
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.XRay.ToString();
    public int TubeStateProgress { get; init; }
    public int DetectorStateProgress { get; init; }
}

public class XRayQualityAssurance(FullBodyDeviceControl fullBodyDeviceControl):IQaOperation
{
    public async IAsyncEnumerable<IQaProgress> DoQa(Guid QaId)
    {
        await Task.Delay(TimeSpan.FromSeconds(1));
        yield return new XRayQaProgress
        {
            QaId = QaId,
            TubeStateProgress = 100,
            DetectorStateProgress = 100
        };
    }

    public async Task StopQa(Guid qaId)
    {
        throw new NotImplementedException();
    }
}