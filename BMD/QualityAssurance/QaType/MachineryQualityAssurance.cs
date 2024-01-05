namespace BMD.QualityAssurance.QaType;

public record MachineryQaState: IQaState
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.Machinery.ToString();
}

public class MachineryQualityAssurance
{
    
}