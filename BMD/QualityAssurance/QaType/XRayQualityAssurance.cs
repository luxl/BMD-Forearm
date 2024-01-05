namespace BMD.QualityAssurance.QaType;

public record XRayQaState: IQaState
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.XRay.ToString();
}

public class XRayQualityAssurance
{
    
}