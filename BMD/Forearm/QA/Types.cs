using DataModel;

namespace BMD.Forearm.QA
{
    public record QaHistory
    {
        public required QualityAssuranceSchema.QualityAssurance Qa { get; set; }
        public required QualityAssuranceSchema.Result Result { get; set; }
        public required Guid ScanId { get; set; }
    }

    public record QaOutputResult
    {
        public required double Bmd { get; set; }
        public required double Ratio { get; set; }
    }

    public record QaOutput
    {
        public required QaOutputResult QAResult { get; set; }
    }
}
