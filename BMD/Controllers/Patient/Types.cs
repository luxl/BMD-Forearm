using System.Text.Json;
using System.Text.Json.Serialization;
using Database.Migrations._0._0._0._0._202503;
using DataModel;
using MessagePack;
using static DataModel.PatientSchema;

namespace BMD.Controllers.Patient
{
    public record HttpRiskFactor
    {
        [Key("id")]
        public required Guid? Id { get; init; } // uuid
        [Key("reportDate")]
        public DateTimeOffset? ReportDate { get; init; }
        public DbRiskFactors RiskFactors { get; init; }
    }

    public record PatientStudyInfo
    {
        public required DateTimeOffset CreatedAt { get; init; }
    }

    public record RegisterPatientEntity
    {
        public required Guid Id { get; init; }
        public required string ExternalId { get; init; }
        public required string Name { get; init; }
        public required string CurrentSex { get; init; }
        //public required DataModel.Types.Patient.Sex CurrentSex { get; init; }
        public float? CurrentHeight { get; init; }
        public float? CurrentWeight { get; init; }
        public double? CurrentArmLength { get; init; }//添加手表长度
        private DateTimeOffset _birthday;
        public required DateTimeOffset Birthday
        {
            get => _birthday;
            init
            {
                if (value > DateTimeOffset.UtcNow)
                    throw new BadHttpRequestException("Birthday cannot be a date in future!");
                _birthday = value;
            }
        }
        public required string Race { get; init; }

        //public required DataModel.Types.Patient.Race Race { get; init; }
        public required string ContactPhoneNumber { get; init; }
        public string? Address { get; init; }
        public DateTimeOffset? RegisterTime { get; init; }
        public DateTimeOffset? UpdateTime {  get; init; }
        public HttpRiskFactor? RiskFactor { get; init; }
        public PatientStudyInfo[]? Studies { get; init; }
    }
    public record UpdatePatientEntity
    {
        public required Guid Id { get; init; }
        public required string ExternalId { get; init; }
        public required string Name { get; init; }
        public float? CurrentHeight { get; init; }
        public float? CurrentWeight { get; init; }
        public double? CurrentArmLength { get; init; }//添加手表长度

        private DateTimeOffset _birthday;
        public required DateTimeOffset Birthday
        {
            get => _birthday;
            init
            {
                if (value > DateTimeOffset.UtcNow)
                    throw new BadHttpRequestException("Birthday cannot be a date in future!");
                _birthday = value;
            }
        }
        public required string CurrentSex { get; init; }
        public required string Race { get; init; }
        public required string ContactPhoneNumber { get; init; }
        public string? Address { get; init; }
        public required HttpRiskFactor? RiskFactor { get; init; }
    }


    public static class Types
    {
        public static RiskFactor ToRiskFactor(this HttpRiskFactor hr, Guid patientId)
        {
            var factors = hr.RiskFactors;

            return new RiskFactor
            {
                Id = hr.Id ?? Guid.NewGuid(),
                PatientId = patientId,
                ReportDate = hr.ReportDate ?? DateTimeOffset.Now,
                RiskFactors = JsonSerializer.Serialize(factors, new JsonSerializerOptions(){PropertyNamingPolicy = null})
            };
        }
                

        public static HttpRiskFactor ToHttpRiskFactor(this RiskFactor riskFactor) =>
            new HttpRiskFactor
            {
                Id = riskFactor.Id,
                ReportDate = riskFactor.ReportDate,
                RiskFactors = JsonSerializer.Deserialize<DbRiskFactors>(riskFactor.RiskFactors, new JsonSerializerOptions(){PropertyNamingPolicy = null})!
            };

        public static PatientSchema.Patient ToPatient(this RegisterPatientEntity posPatient) =>
            new PatientSchema.Patient
            {
                Id = posPatient.Id,
                ExternalId = posPatient.ExternalId == "" ? posPatient.Id.ToString(): posPatient.ExternalId,
                Name = posPatient.Name,
                CurrentSex = posPatient.CurrentSex.ToString(),
                CurrentHeight = posPatient.CurrentHeight,
                CurrentWeight = posPatient.CurrentWeight,
                CurrentArmLength = posPatient.CurrentArmLength,//添加手臂长度
                Birthday = posPatient.Birthday,
                Race = posPatient.Race.ToString(),
                ContactPhoneNumber = posPatient.ContactPhoneNumber,
                Address = posPatient.Address,
                RegisterTime = posPatient.RegisterTime ?? DateTimeOffset.UtcNow,
                UpdateTime = posPatient?.UpdateTime ?? DateTimeOffset.UtcNow,
            };

        public static RegisterPatientEntity ToRegisterPatient(this PatientSchema.Patient patient, HttpRiskFactor? riskFactor, PatientStudyInfo[]? patientStudyInfo) =>
              new RegisterPatientEntity
              {
                  Id = patient.Id,
                  ExternalId = patient.ExternalId,
                  Name = patient.Name,
                  CurrentSex = patient.CurrentSex.ToString(),
                  CurrentHeight = patient.CurrentHeight,
                  CurrentWeight = patient.CurrentWeight,
                  Birthday = patient.Birthday,
                  Race = patient.Race.ToString(),
                  ContactPhoneNumber = patient.ContactPhoneNumber,
                  Address = patient.Address,
                  RegisterTime = patient.RegisterTime,
                  UpdateTime = patient.UpdateTime,
                  RiskFactor = riskFactor,
                  Studies = patientStudyInfo
              };
    }
}
