using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.PatientSchema;
using static DataModel.StudySchema;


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
        public required byte? PatientAge { get; set; }
        public required DataModel.Types.Patient.Sex? PatientSex { get; set; }
        public required float? PatientHight { get; set; }
        public required float? PatientWeight { get; set; }
        public required Guid OperatorId { get; set; }
        public required Guid RequestingDoctorId { get; set; }
        public required Guid RequestingDepartmentId { get; set; }
        public required Guid? RiskFactorId { get; set; }
        public required DateTimeOffset? CreatedAt { get; set; }
        public string[]? ScanNames { get; set; }
    }

    private async Task<StudySchema.Study> ParseStudy(HttpStudy study, CancellationToken cancel = default)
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

    private HttpStudy ParseHttpStudy(StudySchema.Study study, string[]? scanNames)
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

    private IQueryable<HttpStudy> GetHttpStudys(IQueryable<StudySchema.Study> studyQuery)
    {
        var fullInfo =
            from study in studyQuery
            join sp_ in db.Protocol.StudyProtocols on study.Id equals sp_.StudyId into sps
            from sp in sps.DefaultIfEmpty()
            join protocol_ in db.Protocol.Protocols on sp.ProtocolId equals protocol_.Id into protocolList
            from protocol in protocolList.DefaultIfEmpty()
            join ps_ in db.Scan.ProtocolScans on protocol.Id equals ps_.ProtocolId into pss
            from ps in pss.DefaultIfEmpty()
            join scan_ in db.Scan.Scans on ps.ScanId equals scan_.Id into scanList
            from scan in scanList.DefaultIfEmpty()
            select new { study, ScanName = scan.Name };

        var groupInfo =
            (from s in fullInfo.AsEnumerable()
             group s by s.study.Id into sg
             select sg.DefaultIfEmpty()).AsQueryable();

        var result =
            groupInfo
                .Select(g =>
                    ParseHttpStudy(g.First().study, g.Aggregate((new List<string>()).AsEnumerable(), (prev, curr) => prev.Append(curr.ScanName)).ToArray())
                );
        return result;
    }
    private IQueryable<HttpStudy> GetHttpStudys() => GetHttpStudys(db.Study.Studies);

    private Task<HttpStudy> GetHttpStudyById(Guid id, CancellationToken cancel = default) => GetHttpStudys(db.Study.Studies.Where(s => s.Id == id)).SingleAsync(cancel);


    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpStudy))]
    public async Task<IActionResult> GetStudy([FromRoute] Guid id, CancellationToken cancel)
    {
        var study = await db.Study.Studies.FindAsync(id, cancel);
        if (study == null)
        {
            return NotFound();
        }
        return Ok(await GetHttpStudyById(study.Id, cancel));
    }

    [HttpPost("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<HttpStudy[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var listToFilter = await GetHttpStudys().ToArrayAsync();


            return await ControllerTool.FilterMethod(reader, listToFilter.AsQueryable(), fl => fl.OrderByDescending(f => f.CreatedAt), cancel);
        }
    }

    /*    [HttpGet("patient/{patientId}")]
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
    */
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
            return Ok(ParseHttpStudy(study, null));
        }
        await study.InsertToDbAsync(db, cancel);

        return Ok(ParseHttpStudy(study, null));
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

