using BMD.DeviceControl;

namespace BMD.QualityAssurance.QaType;

public record BaseQaState: IQaState
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.Base.ToString();
    public int DbCheckProgress { get; init; }
    public int ScannerCheckProgress { get; init; }
    public int QaModelCheckProgress { get; init; }
}

public class BaseQualityAssurance(FullBodyDeviceControl fullBodyDeviceControl): IQaOperation
{
    public async IAsyncEnumerable<IQaState> DoQa(Guid QaId)
    {
        await Task.Delay(TimeSpan.FromMilliseconds(1000));
        yield return new BaseQaState
        {
            QaId = QaId,
            DbCheckProgress = 100,
            ScannerCheckProgress = 100,
            QaModelCheckProgress = 100
        };
    }
}