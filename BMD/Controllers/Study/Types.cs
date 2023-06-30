using DataModel;
using LinqToDB;
using Newtonsoft.Json;

namespace BMD.Controllers.Study
{
    public record ScanNameWithType
    {
        public required string Name { get; set; } 
        public required string Type { get; set; }
    }

    public record HttpStudy
    {
        public required Guid Id { get; init; }
        public required Guid PatientId { get; init; }

        public byte? PatientAge { get; init; }

        public string? PatientSex { get; init; }

        //public required DataModel.Types.Patient.Sex? PatientSex { get; init; }
        public float? PatientHight { get; init; }
        public float? PatientWeight { get; init; }
        public required Guid OperatorId { get; init; }
        public Guid? RequestingDoctorId { get; init; }
        public Guid? RequestingDepartmentId { get; init; }
        public Guid? RiskFactorId { get; init; }
        public DateTimeOffset? CreatedAt { get; init; }
        public ScanNameWithType[]? ScanNameWithType { get; init; }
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
                PatientSex = study.PatientSex ?? patient.CurrentSex,
                PatientHigh = study.PatientHight ?? patient.CurrentHeight,
                PatientWeight = study.PatientWeight ?? patient.CurrentWeight,
                OperatorId = study.OperatorId,
                RequestingDoctorId = study.RequestingDoctorId,
                RequestingDepartmentId = study.RequestingDepartmentId,
                RiskFactorId = study.RiskFactorId,
                CreatedAt = createAt,
            };
        }

        public static HttpStudy ToHttpStudy(this StudySchema.Study study, ScanNameWithType[]? scanNameWithTypes)
        {
            return new HttpStudy
            {
                Id = study.Id,
                PatientId = study.PatientId,
                PatientAge = study.PatientAge,
                PatientSex = study.PatientSex,
                PatientHight = study.PatientHigh,
                PatientWeight = study.PatientWeight,
                OperatorId = study.OperatorId,
                RequestingDoctorId = study.RequestingDoctorId,
                RequestingDepartmentId = study.RequestingDepartmentId,
                RiskFactorId = study.RiskFactorId,
                CreatedAt = study.CreatedAt,
                ScanNameWithType = scanNameWithTypes
            };
        }
    }
}
