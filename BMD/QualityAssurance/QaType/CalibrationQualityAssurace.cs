namespace BMD.QualityAssurance.QaType;

public record CalibrationQaState: IQaState
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.Calibration.ToString();
}

public class CalibrationQualityAssurace
{
    
}