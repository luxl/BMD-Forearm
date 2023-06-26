using DataModel;
using LinqToDB;

namespace BMD.Controllers.Study
{
    public record HttpStudy
    {
        public required Guid Id { get; init; }
        public required Guid PatientId { get; init; }
        public required byte? PatientAge { get; init; }
        public required DataModel.Types.Patient.Sex? PatientSex { get; init; }
        public required float? PatientHight { get; init; }
        public required float? PatientWeight { get; init; }
        public required Guid OperatorId { get; init; }
        public required Guid? RequestingDoctorId { get; init; }
        public required Guid? RequestingDepartmentId { get; init; }
        public required Guid? RiskFactorId { get; init; }
        public required DateTimeOffset? CreatedAt { get; init; }
        public string[]? ScanNames { get; init; }
    }
    public static class Types
    {
        public static async Task<StudySchema.Study> ToStudy(this HttpStudy study, BmdDb db, CancellationToken cancel = default)
        {
            var patient = await db.Patient.Patients.Where(p => p.Id == study.PatientId).SingleAsync(cancel);

            var createAt = study.CreatedAt ?? DateTimeOffset.UtcNow;

            return new StudySchema.Study
            {
                Id = study.Id,
                PatientId = study.PatientId,
                PatientAge = study.PatientAge ?? (byte)(createAt.UtcDateTime.Year - patient.Birthday.UtcDateTime.Year),
                PatientSex = study.PatientSex.ToString() ?? patient.CurrentSex.ToString(),
                PatientHigh = study.PatientHight ?? patient.CurrentHeight,
                PatientWeight = study.PatientWeight ?? patient.CurrentWeight,
                OperatorId = study.OperatorId,
                RequestingDoctorId = study.RequestingDoctorId,
                RequestingDepartmentId = study.RequestingDepartmentId,
                RiskFactorId = study.RiskFactorId,
                CreatedAt = createAt,
            };
        }

        public static HttpStudy ToHttpStudy(this StudySchema.Study study, string[]? scanNames)
        {
            return new HttpStudy
            {
                Id = study.Id,
                PatientId = study.PatientId,
                PatientAge = study.PatientAge,
                PatientSex = Enum.Parse<DataModel.Types.Patient.Sex>(study.PatientSex),
                PatientHight = study.PatientHigh,
                PatientWeight = study.PatientWeight,
                OperatorId = study.OperatorId,
                RequestingDoctorId = study.RequestingDoctorId,
                RequestingDepartmentId = study.RequestingDepartmentId,
                RiskFactorId = study.RiskFactorId,
                CreatedAt = study.CreatedAt,
                ScanNames = scanNames
            };
        }
    }
}
