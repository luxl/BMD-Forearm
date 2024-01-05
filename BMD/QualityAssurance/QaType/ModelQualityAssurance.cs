namespace BMD.QualityAssurance.QaType;

public record ModelQaState: IQaState
{
    public Guid QaId { get; init; }
    public string Kind => QaKindTypes.Model.ToString();
}

public class ModelQualityAssurance
{
    
}