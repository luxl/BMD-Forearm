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
        [Key("lumbarSpineFracture")]
        public required bool LumbarSpineFracture { get; init; }
        [Key("hipJointFracture")]
        public required bool HipJointFracture { get; init; }
        [Key("forearmFracture")]
        public required bool ForearmFracture { get; init; }
        [Key("excessiveSmoking")]
        public required bool ExcessiveSmoking { get; init; }
        [Key("chronicAlcoholism")]
        public required bool ChronicAlcoholism { get; init; }
        [Key("frequentCarbonatedDrinks")]
        public required bool FrequentCarbonatedDrinks { get; init; }
        [Key("oftenStayUpLate")]
        public required bool OftenStayUpLate { get; init; }
        [Key("menopausalWomen")]
        public required bool MenopausalWomen { get; init; }
        [Key("exerciseRegularly")]
        public required bool ExerciseRegularly { get; init; }
        [Key("longTermCoffeeIntake")]
        public required bool LongTermCoffeeIntake { get; init; }
        [Key("useHormoneDrugs")]
        public required bool UseHormoneDrugs { get; init; }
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
        public required float CurrentHeight { get; init; }
        public required float CurrentWeight { get; init; }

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
        public required float CurrentHeight { get; init; }
        public required float CurrentWeight { get; init; }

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
        public static RiskFactor ToRiskFactor(this HttpRiskFactor httpRiskFactor, Guid patientId) =>
                new RiskFactor
                {
                    Id = httpRiskFactor.Id ?? Guid.NewGuid(),
                    PatientId = patientId,
                    ReportDate = httpRiskFactor.ReportDate ?? DateTimeOffset.Now,
                    LumbarSpineFracture = httpRiskFactor.LumbarSpineFracture,
                    HipJointFracture = httpRiskFactor.HipJointFracture,
                    ForearmFracture = httpRiskFactor.ForearmFracture,
                    ExcessiveSmoking = httpRiskFactor.ExcessiveSmoking,
                    ChronicAlcoholism = httpRiskFactor.ChronicAlcoholism,
                    FrequentCarbonatedDrinks = httpRiskFactor.FrequentCarbonatedDrinks,
                    OftenStayUpLate = httpRiskFactor.OftenStayUpLate,
                    MenopausalWomen = httpRiskFactor.MenopausalWomen,
                    ExerciseRegularly = httpRiskFactor.ExerciseRegularly,
                    LongTermCoffeeIntake = httpRiskFactor.LongTermCoffeeIntake,
                    UseHormoneDrugs = httpRiskFactor.UseHormoneDrugs
                };

        public static HttpRiskFactor ToHttpRiskFactor(this RiskFactor riskFactor) =>
            new HttpRiskFactor
            {
                Id = riskFactor.Id,
                ReportDate = riskFactor.ReportDate,
                LumbarSpineFracture = riskFactor.LumbarSpineFracture,
                HipJointFracture = riskFactor.HipJointFracture,
                ForearmFracture = riskFactor.ForearmFracture,
                ExcessiveSmoking = riskFactor.ExcessiveSmoking,
                ChronicAlcoholism = riskFactor.ChronicAlcoholism,
                FrequentCarbonatedDrinks = riskFactor.FrequentCarbonatedDrinks,
                OftenStayUpLate = riskFactor.OftenStayUpLate,
                MenopausalWomen = riskFactor.MenopausalWomen,
                ExerciseRegularly = riskFactor.ExerciseRegularly,
                LongTermCoffeeIntake = riskFactor.LongTermCoffeeIntake,
                UseHormoneDrugs = riskFactor.UseHormoneDrugs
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
