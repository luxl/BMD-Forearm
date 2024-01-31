using BMD.Controllers.Patient;
using BMD.SignalRHub;

namespace BMD.His
{
    [SignalRSubject("patient.his")]
    public record HisPatientEntity
    {
        public Guid? Id { get; init; }
        public required string ExternalId { get; init; }
        public string? Name { get; init; }
        public float? CurrentHeight { get; init; }
        public float? CurrentWeight { get; init; }

        private DateTimeOffset? _birthday;
        public DateTimeOffset? Birthday
        {
            get => _birthday;
            init
            {
                if (value > DateTimeOffset.UtcNow)
                    throw new BadHttpRequestException("Birthday cannot be a date in future!");
                _birthday = value;
            }
        }
        public string? CurrentSex { get; init; }
        public string? Race { get; init; }
        public string? ContactPhoneNumber { get; init; }
        public string? Address { get; init; }
        public HttpRiskFactor? RiskFactor { get; init; }
    }
}
