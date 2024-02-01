using BMD.Activation;
using BMD.Controllers.Tool;
using BMD.His;
using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.PatientSchema;
namespace BMD.Controllers.Patient;

[ApiController]
[Route("api/[controller]")]
public class PatientController(BmdDb db, IHisService hisService) : ControllerBase
{
    private IQueryable<RegisterPatientEntity> GetRegisterPatient()
    {
        // select the newest risk factor report for each patient
        var patientNewestRiskFactors = db.Patient.RiskFactors.PatientNewestRiskFactors();

        var tmp =
            from patient in db.Patient.Patients
            join rf in patientNewestRiskFactors on patient.Id equals rf.PatientId into rfj
            from patientRiskFactor in rfj.DefaultIfEmpty()
            join study_ in db.Study.Studies on patient.Id equals study_.PatientId into studies
            from study in studies.DefaultIfEmpty()
            select new { patient, patientRiskFactor, study };

        var result =
            from t in tmp.AsEnumerable()
            group t by t.patient.Id into ts
            select
                ts.First().patient.ToRegisterPatient(
                    ts.First().patientRiskFactor == null ? null : ts.First().patientRiskFactor.ToHttpRiskFactor(),
                    ts.Aggregate(Array.Empty<PatientStudyInfo>().AsEnumerable(), (prev, curr) =>
                        curr.study == null ? prev : prev.Append(new PatientStudyInfo { CreatedAt = curr.study.CreatedAt })
                    ).ToArray());
        return result.AsQueryable();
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
                ExternalId = patient.ExternalId,
                CurrentSex = patient.CurrentSex,
                CurrentHeight = patient.CurrentHeight,
                CurrentWeight = patient.CurrentWeight,
                Birthday = patient.Birthday,
                Race = patient.Race,
                ContactPhoneNumber = patient.ContactPhoneNumber,
                Address = patient.Address,
                RegisterTime = patient.RegisterTime,
                RiskFactor = patientNewestRiskFactors == null ? null : patientNewestRiskFactors.ToHttpRiskFactor()
            };

        return result;
    }

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(RegisterPatientEntity))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetPatient([FromRoute] Guid id, CancellationToken cancel)
    {
        var patient = await db.Patient.Patients.FindAsync(id, cancel);
        if (patient == null)
        {
            return NotFound();
        }
        var res = await GetRegisterPatient(patient, cancel);
        return Ok(res);
    }

    [HttpPost("his/test")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HisPatientEntity))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> TestPatientHis(CancellationToken cancel)
    {
        await hisService.NotifyPatientEntity(await hisService.GetPatientEntity("",cancel),cancel);

        return Ok();
    }

    [HttpGet("his/{externalId}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HisPatientEntity))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetPatientHisInfo([FromRoute] string externalId, CancellationToken cancel)
    {
        var hisVal = await hisService.GetPatientEntity(externalId, cancel);
        var patient = await db.Patient.Patients.Where(p => p.ExternalId == externalId).SingleOrDefaultAsync(cancel);

        if(patient == null)
        {
            return Ok(hisVal);
        }

        var reg = await GetRegisterPatient(patient, cancel);

        var res = hisVal with
        {
            Id = patient.Id,
            Name = hisVal.Name != null ? hisVal.Name : patient.Name,
            CurrentHeight = hisVal.CurrentHeight != null ? hisVal.CurrentHeight : patient.CurrentHeight,
            CurrentWeight = hisVal.CurrentWeight != null ? hisVal.CurrentWeight : patient.CurrentWeight,
            Birthday = hisVal.Birthday != null ? hisVal.Birthday : patient.Birthday,
            CurrentSex = hisVal.CurrentSex != null ? hisVal.CurrentSex : patient.CurrentSex,
            Race = hisVal.Race != null ? hisVal.Race : patient.Race,
            ContactPhoneNumber = hisVal.ContactPhoneNumber != null ? hisVal.ContactPhoneNumber : patient.ContactPhoneNumber,
            Address = hisVal.Address != null ? hisVal.Address : patient.Address,
            RiskFactor = hisVal.RiskFactor != null ? hisVal.RiskFactor : reg.RiskFactor
        };

        return Ok(res);
    }


    [HttpPost("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<RegisterPatientEntity[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var listToFilter = GetRegisterPatient();
            return await ControllerTool.FilterMethod(reader, listToFilter, fl => fl.OrderByDescending(f => f.UpdateTime), cancel);
        }
    }

    // TODO
    [HttpGet("fuzzy-name/{name}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(string[]))]
    public async Task<IActionResult> GetPossibleName([FromRoute] string name, CancellationToken cancel)
    {
        var splitName = name.Trim().Split(' ');
        var fuzzyNames =
            db.Patient.Patients
                .Where(p =>
                    splitName.All(f => p.Name.Contains(f))
                ).Select(p => p.Name).ToArrayAsync(cancel);
        return Ok(await fuzzyNames);
    }

    [ActivationAuthorization]
    [HttpPost("register")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(RegisterPatientEntity))]
    public async Task<IActionResult> AddPatient([FromBody] RegisterPatientEntity posPatient, CancellationToken cancel)
    {
        using var trans = await db.BeginTransactionAsync(cancel);

        try
        {
            var patient = posPatient.ToPatient();
            await patient.InsertToDbAsync(db, cancel);
            if (posPatient.RiskFactor != null)
            {
                var riskFactor = posPatient.RiskFactor.ToRiskFactor(posPatient.Id);
                await riskFactor.InsertToDbAsync(db, cancel);
            }
            await trans.CommitAsync(cancel);
            return Ok(patient);
        }
        catch
        {
            await trans.RollbackAsync(cancel);
            throw;
        }
    }

    [ActivationAuthorization]
    [HttpPut]
    public async Task<IActionResult> UpdatePatient([FromBody] UpdatePatientEntity upPatient, CancellationToken cancel)
    {
        if ((await db.Patient.Patients.FindAsync(upPatient.Id, cancel)) == null)
        {
            return NotFound();
        }

        using var trans = await db.BeginTransactionAsync(cancel);
        try
        {
            await
                db.Patient.Patients
                .Where(p => p.Id == upPatient.Id)
                .Set(p => p.Name, upPatient.Name)
                .Set(p => p.CurrentSex, upPatient.CurrentSex)
                .Set(p => p.CurrentHeight, upPatient.CurrentHeight)
                .Set(p => p.CurrentWeight, upPatient.CurrentWeight)
                .Set(p => p.Birthday, upPatient.Birthday)
                .Set(p => p.Race, upPatient.Race)
                .Set(p => p.ContactPhoneNumber, upPatient.ContactPhoneNumber)
                .Set(p => p.Address, upPatient.Address)
                .Set(p => p.UpdateTime, DateTimeOffset.UtcNow)
                .UpdateAsync(cancel);

            if (upPatient.RiskFactor != null)
            {
                var currentRisk = await db.Patient.RiskFactors.PatientNewestRiskFactorsById(upPatient.Id).SingleOrDefaultAsync(cancel);
                var upRisk = upPatient.RiskFactor.ToRiskFactor(upPatient.Id);

                if (currentRisk == null || JsonConvert.SerializeObject(currentRisk) != JsonConvert.SerializeObject(upRisk))
                {
                    await (upPatient.RiskFactor with
                    {
                        Id = Guid.NewGuid(),
                        ReportDate = DateTimeOffset.UtcNow
                    }).ToRiskFactor(upPatient.Id).InsertToDbAsync(db, cancel);
                }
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

    [ActivationAuthorization]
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
            using var transaction = await db.BeginTransactionAsync(cancel);

            await patient.FullDeleteDbAsync(db, cancel);
            await transaction.CommitAsync(cancel);
            return Ok();
        }
    }
}

