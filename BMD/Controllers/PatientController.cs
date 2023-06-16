using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using Swashbuckle.AspNetCore.Annotations;
using System.Linq.Dynamic.Core;
using System.Text;
using static BMD.Controllers.PatientController;
using static DataModel.PatientSchema;


namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PatientController : ControllerBase
{


    private readonly BmdDb db;
    public PatientController(BmdDb db)
    {
        this.db = db;
    }

    public record HttpRiskFactor
    {
        public required Guid Id { get; set; } // uuid
        public required Guid PatientId { get; set; } // uuid
        public DateTimeOffset? ReportDate { get; set; }
        public required bool LumbarSpineFracture { get; set; } 
        public required bool HipJointFracture { get; set; } 
        public required bool ForearmFracture { get; set; }
        public required bool ExcessiveSmoking { get; set; } 
        public required bool ChronicAlcoholism { get; set; }
        public required bool FrequentCarbonatedDrinks { get; set; }
        public required bool OftenStayUpLate { get; set; }
        public required bool MenopausalWomen { get; set; }
        public required bool ExerciseRegularly { get; set; }
        public required bool LongTermCoffeeIntake { get; set; }
        public required bool UseHormoneDrugs { get; set; }
    }
    private PatientSchema.RiskFactor ParseRiskFactor(HttpRiskFactor httpRiskFactor) =>
            new PatientSchema.RiskFactor
            {
                Id = httpRiskFactor.Id,
                PatientId = httpRiskFactor.PatientId,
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

    private HttpRiskFactor ParseHttpRiskFactor(PatientSchema.RiskFactor riskFactor) =>
    new HttpRiskFactor
            {
                Id = riskFactor.Id,
                PatientId = riskFactor.PatientId,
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

    public record RegisterPatientEntity
    {
        public required Guid Id { get; init; }
        public required string Name { get; init; }
        public required DataModel.Types.Patient.Sex CurrentSex { get; init; }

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
        public required DataModel.Types.Patient.Race Race { get; init; }
        public required string ContactPhoneNumber { get; init; }
        public string? Address { get; init; }
        public DateTimeOffset? RegisterTime { get; init; }
        public HttpRiskFactor? RiskFactor { get; init; }
    }

    private PatientSchema.Patient ParsePatient(RegisterPatientEntity posPatient) =>
        new PatientSchema.Patient
        {
            Id = posPatient.Id,
            Name = posPatient.Name,
            CurrentSex = posPatient.CurrentSex.ToString(),
            Birthday = posPatient.Birthday,
            Race = posPatient.Race.ToString(),
            ContactPhoneNumber = posPatient.ContactPhoneNumber,
            Address = posPatient.Address,
            RegisterTime = posPatient.RegisterTime ?? DateTimeOffset.UtcNow
        };

    private IQueryable<RegisterPatientEntity> GetRegisterPatient()
    {
        // select the newest risk factor report for each patient
        var patientNewestRiskFactors = db.Patient.RiskFactors.PatientNewestRiskFactors();

        var result =
            from patient in db.Patient.Patients
            join rf in patientNewestRiskFactors on patient.Id equals rf.PatientId into rfj
            from subrf in rfj.DefaultIfEmpty()
            select new RegisterPatientEntity
            {
                Id = patient.Id,
                Name = patient.Name,
                CurrentSex = Enum.Parse<DataModel.Types.Patient.Sex>(patient.CurrentSex),
                Birthday = patient.Birthday,
                Race = Enum.Parse<DataModel.Types.Patient.Race>(patient.Race),
                ContactPhoneNumber = patient.ContactPhoneNumber,
                Address = patient.Address,
                RegisterTime = patient.RegisterTime,
                RiskFactor = subrf == null ? null : ParseHttpRiskFactor(subrf)
            };

        return result;
    }

    private async Task<RegisterPatientEntity> GetRegisterPatient(PatientSchema.Patient patient, CancellationToken token = default)
    {
        // select the newest risk factor report for each patient
        var patientNewestRiskFactors = await db.Patient.RiskFactors.PatientNewestRiskFactorsById(patient.Id).SingleOrDefaultAsync(token);

        var result =
            new RegisterPatientEntity
            {
                Id = patient.Id,
                Name = patient.Name,
                CurrentSex = Enum.Parse<DataModel.Types.Patient.Sex>(patient.CurrentSex),
                Birthday = patient.Birthday,
                Race = Enum.Parse<DataModel.Types.Patient.Race>(patient.Race),
                ContactPhoneNumber = patient.ContactPhoneNumber,
                Address = patient.Address,
                RegisterTime = patient.RegisterTime,
                RiskFactor = patientNewestRiskFactors == null ? null : ParseHttpRiskFactor(patientNewestRiskFactors)
            };

        return result;
    }

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK,Type = typeof(RegisterPatientEntity))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetPatient([FromRoute] Guid id, CancellationToken cancel)
    {
        var patient = await db.Patient.Patients.FindAsync(id, cancel);
        if (patient == null)
        {
            return NotFound();
        }
        var res = await GetRegisterPatient(patient,cancel);
        return Ok(res);
    }

    [HttpGet("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(RegisterPatientEntity[]))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var filter = await reader.ReadToEndAsync(cancel);
            var postDbFilter = JsonConvert.DeserializeObject<PostDbFilter>(filter) ?? throw new BadHttpRequestException("invalid filter");

            var filteredList = DbFilter.StartFilter(GetRegisterPatient(), postDbFilter);

            var applyOrderIfNoOrder = postDbFilter.OrderBy == null ? filteredList.OrderByDescending(f => f.RegisterTime) : filteredList;

            var filteredListArray = await filteredList.ToArrayAsync(cancel);

            var targetPage = postDbFilter.Page == null ? filteredListArray : filteredListArray.Skip((postDbFilter.Page.PageIndex - 1) * postDbFilter.Page.PageSize).Take(postDbFilter.Page.PageSize);
            return Ok(targetPage);
        }
    }

    // TODO
    [HttpGet("fuzzy-name/{name}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(string[]))]
    public async Task<IActionResult> GetPossibleName([FromRoute] string name,CancellationToken cancel)
    {
        var splitName = name.Trim().Split(' ');
        var fuzzyNames =
            db.Patient.Patients
                .Where(p =>
                    splitName.All(f => p.Name.Contains(f))
                ).Select(p => p.Name).ToArrayAsync(cancel);
        return Ok(await fuzzyNames);
    }

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(RegisterPatientEntity))]
    public async Task<IActionResult> AddPatient([FromForm] RegisterPatientEntity posPatient, CancellationToken cancel)
    {
        using var trans = await db.BeginTransactionAsync(cancel);
        
        try
        {
            var patient = ParsePatient(posPatient);
            await patient.InsertToDbAsync(db, cancel);
            var riskFactor = ParseRiskFactor(posPatient.RiskFactor);
            await riskFactor.InsertToDbAsync(db, cancel);
            await trans.CommitAsync(cancel);
            return Ok(patient);
        }
        catch
        {
            await trans.RollbackAsync(cancel);
            throw;
        }
    }
    public record UpdatePatientEntity
    {
        public required Guid Id { get; init; }
        public required string Name { get; init; }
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
        public required DataModel.Types.Patient.Race Race { get; init; }
        public required string ContactPhoneNumber { get; init; }
        public string? Address { get; init; }
        public required PatientSchema.RiskFactor? RiskFactor { get; init; }
    }

    [HttpPut]
    public async Task<IActionResult> UpdatePatient([FromForm] UpdatePatientEntity upPatient, CancellationToken cancel)
    {
        using var trans = await db.BeginTransactionAsync(cancel);
        try
        {
            await
                db.Patient.Patients
                .Where(p => p.Id == upPatient.Id)
                .Set(p => p.Name, upPatient.Name)
                .Set(p => p.Birthday, upPatient.Birthday)
                .Set(p => p.Race, upPatient.Race.ToString())
                .Set(p => p.ContactPhoneNumber, upPatient.ContactPhoneNumber)
                .Set(p => p.Address, upPatient.Address)
                .UpdateAsync(cancel);

            if(upPatient.RiskFactor != null)
            {
                await upPatient.RiskFactor.InsertToDbAsync(db,cancel);
            }
            await trans.CommitAsync(cancel);

            return Ok();
        }
        catch
        {
            await trans.RollbackAsync(cancel);
            throw;
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeletePatient([FromRoute] Guid id, CancellationToken cancel)
    {
        var patient = await db.Patient.Patients.FindAsync(id, cancel);
        if (patient == null)
        {
            return NotFound();
        }
        else
        {
            await patient.FullDeleteDbAsync(db, cancel);
            return Ok();
        }
    }
}

