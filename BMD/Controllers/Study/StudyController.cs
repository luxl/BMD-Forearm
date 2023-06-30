using BMD.Controllers.Protocol;
using BMD.Controllers.Scan;
using BMD.Controllers.Tool;
using BMDControlClient;
using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.PatientSchema;
using static DataModel.StudySchema;


namespace BMD.Controllers.Study;

[ApiController]
[Route("api/[controller]")]

public class StudyController : ControllerBase
{
    private readonly BmdDb db;
    private readonly UserManager<UserSchema.IdentityUser> _userManager;

    public StudyController(BmdDb db, UserManager<UserSchema.IdentityUser> userManager)
    {
        this.db = db;
        this._userManager = userManager;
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
            select new { study, ScanName = scan.Name, ScanType = scan.ScanType };

        var result =
             from s in fullInfo.AsEnumerable()
             group s by s.study.Id into sg
             select sg.DefaultIfEmpty() into g
             select g.First().study.ToHttpStudy(
                 g.Aggregate(
                     new List<ScanNameWithType>().AsEnumerable(), 
                     (prev, curr) => curr.ScanType == null || curr.ScanName == null ? prev : prev.Append(new ScanNameWithType {
                         Name = curr.ScanName,
                         Type = curr.ScanType
                     })
                 ).ToArray());;
        
        return result.AsQueryable();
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

    private IQueryable<HttpScanImageResult> GetStudyFullResultImagesByStudy(IQueryable<StudySchema.Study> studyQuery)
    {
        var result =
            from study in studyQuery
            join sp_ in db.Protocol.StudyProtocols on study.Id equals sp_.StudyId into sps
            from sp in sps.DefaultIfEmpty()
            join protocol_ in db.Protocol.Protocols on sp.ProtocolId equals protocol_.Id into protocolList
            from protocol in protocolList.DefaultIfEmpty()
            join ps_ in db.Scan.ProtocolScans on protocol.Id equals ps_.ProtocolId into pss
            from ps in pss.DefaultIfEmpty()
            join scan in db.Scan.Scans on ps.ScanId equals scan.Id //into scanList
            //from scan in scanList.DefaultIfEmpty()
            join sr_ in db.Scan.ScanResults on scan.Id equals sr_.Id into srList
            from scanResult in srList.DefaultIfEmpty()

            select new HttpScanImageResult
            { 
                Id = scan.Id,
                Name = scan.Name,
                ScanType = scan.ScanType,
                Result = scanResult == null ? null : scanResult.ToHttpScanResult()
            };

        return result;
    }

    [HttpGet("{id}/result-images")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScanImageResult[]))]
    public async Task<IActionResult> GetStudyFullResultImages([FromRoute] Guid id, CancellationToken cancel)
    {
        var study = await db.Study.Studies.FindAsync(id, cancel);
        if (study == null)
        {
            return NotFound();
        }

        var imgs = await GetStudyFullResultImagesByStudy(db.Study.Studies.Where(s => s.Id == id)).ToArrayAsync(cancel);

        return Ok(imgs);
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

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpStudy))]
    public async Task<IActionResult> AddStudy([FromBody] HttpStudy httpStudy, CancellationToken cancel)
    {
        var study = await httpStudy.ToStudy(db, cancel);
        //Check Operator ID for User
        var user = (await _userManager.GetUserAsync(User)) ?? throw new Exception("_userManager.GetUserAsync is null");
        var opValid = await user.CheckOperatorValid(httpStudy.OperatorId, db, cancel);

        if (!opValid)
        {
            return BadRequest("invalid operator");
        }

        if (study.RiskFactorId == null)
        {
            var riskFactorId = await db.Patient.RiskFactors.PatientNewestRiskFactorsById(study.PatientId).Select(r => r.Id).SingleOrDefaultAsync(cancel);

            study.RiskFactorId = riskFactorId;

            await study.InsertToDbAsync(db, cancel);
            return Ok(study.ToHttpStudy(null));
        }

        await study.InsertToDbAsync(db, cancel);

        return Ok(study.ToHttpStudy(null));
    }

    [HttpPost("{id}/add/protocol/{index}")]
    public async Task<IActionResult> AddProtocolToStudy([FromRoute] Guid id, [FromRoute] int index, [FromBody] HttpHQLProtocol httpHqlProtocol, CancellationToken cancel)
    {
        var protocol = httpHqlProtocol.ToProtocol();
        await protocol.InsertAndBindStudyToDbAsync(id, index, db, cancel);
        return Ok();
    }

    [HttpPost("{id}/copy/protocol/{protocolId}/{index}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ProtocolSchema.Protocol))]
    public async Task<IActionResult> CopyProtocolToStudy([FromRoute] Guid id, [FromRoute] int index, [FromRoute] Guid protocolId, CancellationToken cancel)
    {
        var protocol = await db.Protocol.Protocols.FindAsync(protocolId, cancel);

        if (protocol == null)
        {
            return NotFound();
        }

        var copy = await protocol.CopyAndBindStudyAsync(Guid.NewGuid(), id, index, db, cancel);

        return Ok(copy);
    }

    [HttpPost("{id}/copy/protocol/{protocolId}/last")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ProtocolSchema.Protocol))]
    public async Task<IActionResult> CopyProtocolToStudyLast([FromRoute] Guid id, [FromRoute] Guid protocolId, CancellationToken cancel)
    {
        var protocol = await db.Protocol.Protocols.FindAsync(protocolId, cancel);

        if (protocol == null)
        {
            return NotFound();
        }
       
        var copy = await protocol.CopyAndBindStudyAsLastAsync(Guid.NewGuid(), id, db, cancel);

        return Ok(copy);
    }
    [HttpPut]
    public async Task<IActionResult> UpdateStudy([FromBody] HttpStudy httpStudy, CancellationToken cancel)
    {
        if ((await db.Study.Studies.FindAsync(httpStudy.Id, cancel)) == null)
        {
            return NotFound();
        }

        var study = await httpStudy.ToStudy(db, cancel);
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

