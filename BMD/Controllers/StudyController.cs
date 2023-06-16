using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using System.Linq.Dynamic.Core;
using System.Text;
using static BMD.Controllers.PatientController;
using static DataModel.PatientSchema;


namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]

public class StudyController : ControllerBase
{
    private readonly BmdDb db;

    public StudyController(BmdDb db)
    {
        this.db = db;
    }

    public record HttpStudy
    {
        public required Guid Id { get; set; }
        public required Guid PatientId { get; set; }
        public required DataModel.Types.Patient.Sex? PatientSex { get; set; }
        public required float PatientHigh { get; set; }
        public required float PatientWeight { get; set; }
        public required Guid OperatorId { get; set; }
        public required Guid RequestingDoctorId { get; set; }
        public required Guid RequestingDepartmentId { get; set; }
        public required Guid? RiskFactorId { get; set; }
        public required DateTimeOffset? CreatedAt { get; set; }

    }

    private async Task<StudySchema.Study> ParseStudy(HttpStudy study, CancellationToken cancel = default)
    {
        var patientCurrentSex = await db.Patient.Patients.Where(p => p.Id == study.PatientId).Select(p => p.CurrentSex).SingleAsync(cancel);

        return new StudySchema.Study
        {
            Id = study.Id,
            PatientId = study.PatientId,
            PatientSex = study.PatientSex.ToString() ?? patientCurrentSex.ToString(),
            PatientHigh = study.PatientHigh,
            PatientWeight = study.PatientWeight,
            OperatorId = study.OperatorId,
            RequestingDoctorId = study.RequestingDoctorId,
            RequestingDepartmentId = study.RequestingDepartmentId,
            RiskFactorId = study.RiskFactorId,
            CreatedAt = study.CreatedAt ?? DateTimeOffset.UtcNow,
        };
    }

    private HttpStudy ParseHttpStudy(StudySchema.Study study)
    {
        return new HttpStudy
        {
            Id = study.Id,
            PatientId = study.PatientId,
            PatientSex = Enum.Parse<DataModel.Types.Patient.Sex>(study.PatientSex),
            PatientHigh = study.PatientHigh,
            PatientWeight = study.PatientWeight,
            OperatorId = study.OperatorId,
            RequestingDoctorId = study.RequestingDoctorId,
            RequestingDepartmentId = study.RequestingDepartmentId,
            RiskFactorId = study.RiskFactorId,
            CreatedAt = study.CreatedAt
        };
    }

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpStudy))]
    public async Task<IActionResult> GetStudy([FromRoute] Guid id, CancellationToken cancel)
    {
        var study = await db.Study.Studies.FindAsync(id, cancel);
        if (study == null)
        {
            return NotFound();
        }
        return Ok(ParseHttpStudy(study));
    }

    [HttpGet("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpStudy[]))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var filter = await reader.ReadToEndAsync(cancel);
            var postDbFilter = JsonConvert.DeserializeObject<PostDbFilter>(filter) ?? throw new BadHttpRequestException("invalid filter");

            var filteredList = DbFilter.StartFilter(db.Study.Studies.Select(s => ParseHttpStudy(s)), postDbFilter);

            var applyOrderIfNoOrder = postDbFilter.OrderBy == null ? filteredList.OrderByDescending(f => f.CreatedAt) : filteredList;

            var filteredListArray = await filteredList.ToArrayAsync(cancel);

            var targetPage = postDbFilter.Page == null ? filteredListArray : filteredListArray.Skip((postDbFilter.Page.PageIndex - 1) * postDbFilter.Page.PageSize).Take(postDbFilter.Page.PageSize);
            return Ok(targetPage);
        }
    }

    [HttpGet("patient/{patientId}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpStudy[]))]
    public async Task<IActionResult> GetStudiesByPatient([FromRoute] Guid patientId, CancellationToken cancel)
    {
        var patient = await db.Patient.Patients.FindAsync(patientId, cancel);
        if (patient == null)
        {
            return NotFound();
        }

        var studies =
            await (
                from s in db.Study.Studies
                where s.PatientId == patientId
                orderby s.CreatedAt descending
                select s
            ).ToArrayAsync(cancel);

        return Ok(studies.Select(ParseHttpStudy).ToArray());
    }

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpStudy))]
    public async Task<IActionResult> AddStudy([FromForm] HttpStudy httpStudy, CancellationToken cancel)
    {
        var study = await ParseStudy(httpStudy);

        if (study.RiskFactorId == null)
        {
            var riskFactorId = await db.Patient.RiskFactors.PatientNewestRiskFactorsById(study.PatientId).Select(r => r.Id).SingleOrDefaultAsync(cancel);

            study.RiskFactorId = riskFactorId;

            await study.InsertToDbAsync(db, cancel);
            return Ok(ParseHttpStudy(study));
        }
        return Ok(ParseHttpStudy(study));
    }

    [HttpPut]
    public async Task<IActionResult> UpdateStudy([FromForm] HttpStudy httpStudy, CancellationToken cancel)
    {
        var study = await ParseStudy(httpStudy);
        await study.UpdateDbAsync(db, cancel);
        return Ok();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteStudy([FromRoute] Guid id, CancellationToken cancel)
    {
        var study = await db.Study.Studies.FindAsync(id, cancel);

        if (study == null)
        {
            return NotFound();
        }

        await study.FullDeleteDbAsync(db, cancel);

        return Ok();
    }
}

