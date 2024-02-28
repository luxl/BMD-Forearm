using DataModel;

namespace BMD.Forearm.QA
{
    public record QaHistory
    {
        public required QualityAssuranceSchema.QualityAssurance Qa { get; set; }
        public required QualityAssuranceSchema.Result Result { get; set; }
        public required Guid ImageId { get; set; }
    }
}
