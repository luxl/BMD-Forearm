using BMD.Controllers.Protocol;
using BMD.Controllers.Tool;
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
public class PatientController : ControllerBase
{


    private readonly BmdDb db;
    public PatientController(BmdDb db)
    {
        this.db = db;
    }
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
                    ts.Aggregate(Array.Empty<PatientStudyInfo>().AsEnumerable() , (prev, curr) =>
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

    [HttpPost("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<RegisterPatientEntity[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var listToFilter = GetRegisterPatient();
            return await ControllerTool.FilterMethod(reader, listToFilter, fl => fl.OrderByDescending(f => f.RegisterTime), cancel);
        }
    }

/*    [HttpGet("filter/study-time")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<RegisterPatientEntity[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> FilterByStudyTime(
        [FromQuery] DateTimeOffset? earlistTime, 
        [FromQuery] DateTimeOffset? latestTime,
        [FromQuery] int? pageSize,
        [FromQuery] int? pageIndex,
        CancellationToken cancel)
    {
        var listToFilter = GetRegisterPatient();
        var filter = 
            earlistTime == null && latestTime == null 
            ?   listToFilter
            :   from patient in listToFilter
                join study in db.Study.Studies on patient.Id equals study.PatientId
                where (earlistTime == null ? true : study.CreatedAt >= earlistTime) && (latestTime == null ? true : study.CreatedAt <= latestTime)
                group patient by patient.Id into patients
                select patients.First();

        var totalLen = await filter.CountAsync();

        if (pageSize != null) 
        {
            var size = (int)pageSize;
            var index = pageIndex ?? 1;

            var totalPage = (totalLen / size) + (totalLen % size > 0 ? 1 : 0);

            var targetPage = filter.Skip((index - 1) * size).Take(size);

            var targetPageArray = await targetPage.ToArrayAsync(cancel);

            var dbPage = new DbPage<RegisterPatientEntity[]>
            {
                TotalCount = totalLen,
                TotalPage = totalPage,
                Value = targetPageArray
            };
            return Ok(dbPage);
        }
        else
        {
            var dbPage = new DbPage<RegisterPatientEntity[]>
            {
                TotalCount = totalLen,
                TotalPage = 1,
                Value = await filter.ToArrayAsync(cancel)
            };
            return Ok(dbPage);
        }
    }*/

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
                .UpdateAsync(cancel);

            if (upPatient.RiskFactor != null)
            {
                var currentRisk = await db.Patient.RiskFactors.PatientNewestRiskFactorsById(upPatient.Id).SingleOrDefaultAsync(cancel);
                var upRisk = upPatient.RiskFactor.ToRiskFactor(upPatient.Id);

                if (currentRisk == null || JsonConvert.SerializeObject(currentRisk) != JsonConvert.SerializeObject(upRisk))
                {
                    await (upPatient.RiskFactor with 
                    { 
                        Id = Guid.NewGuid() ,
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

