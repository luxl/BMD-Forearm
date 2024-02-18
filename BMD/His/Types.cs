using System.Runtime.Serialization;
using System.Text.Json.Serialization;
using BMD.Analysis;
using BMD.Controllers.Patient;
using BMD.SignalRHub;
using FSharpPlus.Control;
using HIS;
using MessagePack;

namespace BMD.His
{

    [DataContract]
    public enum HisState
    {
        [EnumMember(Value = "Finding")]
        Finding,
        [EnumMember(Value = "Error")]
        Error,
        [EnumMember(Value = "Successful")]
        Successful
    }

    public static class HisMsg
    {
        public static HisErrorEntity HisError(HisError error) => new () { Error = error };
        public static HisFindingEntity HisFinding() => new ();
        public static HisPatientEntity HisSucessful(HIS.Abstract.Patient patient) => patient.ParsePatient();
    }

    [SignalRSubject("patient.his")]
    [Union(0, typeof(HisErrorEntity))]
    [Union(1, typeof(HisFindingEntity))]
    [Union(2, typeof(HisPatientEntity))]
    public record HisMsgEntity
    {
        [JsonConverter(typeof(JsonStringEnumConverter))]
        public HisState Kind { get; init; }
    }

    public record HisErrorEntity() : HisMsgEntity
    {
        [JsonConverter(typeof(JsonStringEnumConverter))]
        public new HisState Kind { get; init; } = HisState.Error;
        public required HIS.HisError Error { get; init; }
    }

    public record HisFindingEntity() : HisMsgEntity
    {
        [JsonConverter(typeof(JsonStringEnumConverter))]
        public new HisState Kind { get; init; } = HisState.Finding;

    }

    public record HisPatientEntity() : HisMsgEntity
    {
        [JsonConverter(typeof(JsonStringEnumConverter))]
        public new HisState Kind { get; init; } = HisState.Successful;

        public Guid? Id { get; init; }
        public required string ExternalId { get; init; }
        public required string Name { get; init; }
        public float? CurrentHeight { get; init; }
        public float? CurrentWeight { get; init; }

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
        public required DataModel.Types.Patient.Sex CurrentSex { get; init; }
        public DataModel.Types.Patient.Race? Race { get; init; }
        public string? ContactPhoneNumber { get; init; }
        public string? Address { get; init; }
        public HttpRiskFactor? RiskFactor { get; init; }
    }

    public static class TypeParsers
    {
        public static DataModel.Types.Patient.Race ToPatientRace(this HIS.Abstract.Race race)
            => race switch
            {
                HIS.Abstract.Race.Yellow => DataModel.Types.Patient.Race.Yellow,
                HIS.Abstract.Race.White => DataModel.Types.Patient.Race.White,
                HIS.Abstract.Race.Black => DataModel.Types.Patient.Race.Black
            };
        public static DataModel.Types.Patient.Sex ToPatientSex(this HIS.Abstract.Gender gender)
            => gender switch
            {
                HIS.Abstract.Gender.Female => DataModel.Types.Patient.Sex.Female,
                HIS.Abstract.Gender.Male => DataModel.Types.Patient.Sex.Male,
                HIS.Abstract.Gender.Other => DataModel.Types.Patient.Sex.Other
            };
        public static HisPatientEntity ParsePatient(this HIS.Abstract.Patient patient)
            => new()
            {
                ExternalId = patient.IdInfo.UniqueId,
                Name = patient.PatientInfo.Name,
                Birthday = patient.PatientInfo.Birthday,
                CurrentHeight = patient.PatientInfo.Height,
                CurrentWeight = patient.PatientInfo.Weight,
                CurrentSex = patient.PatientInfo.Gender.ToPatientSex(),
                Race = patient.PatientInfo.Race?.ToPatientRace(),
                Address = patient.ContactInfo?.Addr,
                ContactPhoneNumber = patient.ContactInfo?.Tel,
            };
    }
}
