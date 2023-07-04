using BMD.Controllers.Scan;
using BMD.Controllers.Study;
using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using HQLHttpLibrary;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.PatientSchema;
using static DataModel.ProtocolSchema;
using static DataModel.StudySchema;


namespace BMD.Controllers.Protocol;

[ApiController]
[Route("api/[controller]")]

public class ProtocolController : ControllerBase
{
    private readonly BmdDb db;

    public ProtocolController(BmdDb db)
    {
        this.db = db;
    }

    private IQueryable<HttpHQLProtocol> GetHttpProtocols() => db.Protocol.Protocols.GetHttpProtocols(db);

    private Task<HttpHQLProtocol> GetHttpProtocolByIdAsync(Guid id, CancellationToken cancel = default) => db.Protocol.Protocols.Where(p => p.Id == id).GetHttpProtocols(db).SingleAsync(cancel);

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpHQLProtocol))]
    public async Task<IActionResult> GetProtocol([FromRoute] Guid id, CancellationToken cancel)
    {
        var p = await db.Protocol.Protocols.FindAsync(id, cancel);
        if (p == null)
        {
            return NotFound();
        }
        return Ok(await GetHttpProtocolByIdAsync(p.Id, cancel));
    }

    [HttpPost("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<HttpHQLProtocol[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var listToFilter = await GetHttpProtocols().ToArrayAsync();

            return await ControllerTool.FilterMethod(reader, listToFilter.AsQueryable(), null, cancel);
        }
    }

    private IQueryable<ProtocolSchema.Protocol> ProtocolTemplateQuery() =>
        from t in db.Protocol.ProtocolTemplates
        join p in db.Protocol.Protocols on t.Id equals p.Id into pg
        from protocol in pg.DefaultIfEmpty()
        select protocol;

    [HttpGet("template")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpHQLProtocol[]))]
    public async Task<IActionResult> GetTemplates(CancellationToken cancel)
    {
        var templateQuery = ProtocolTemplateQuery();
        var result = await templateQuery.GetHttpProtocols(db).ToArrayAsync(cancel);
        return Ok(result);
    }

    [HttpPost("template/filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<HttpHQLProtocol[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> TemplateFilter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var templateQuery = ProtocolTemplateQuery();
            var listToFilter = await templateQuery.GetHttpProtocols(db).ToArrayAsync();
            return await ControllerTool.FilterMethod(reader, listToFilter.AsQueryable(), null, cancel);
        }
    }

    [HttpPost("add")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpHQLProtocol))]
    public async Task<IActionResult> AddProtocol([FromBody] HttpHQLProtocol httpHqlProtocol, CancellationToken cancel)
    {
        var protocol = httpHqlProtocol.ToProtocol();

        await protocol.InsertToDbAsync(db, cancel);

        return Ok(protocol.ToHttpProtocol(null));
    }

    [HttpPost("template/add")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(Guid))]
    public async Task<IActionResult> AddProtocolTemplate([FromBody] HttpHQLProtocol httpHqlProtocol, CancellationToken cancel)
    {
        var protocol = httpHqlProtocol.ToProtocol();

        var templateId = await protocol.AddToTemplateAsync(db, cancel);

        return Ok(templateId);
    }

    [HttpPost("{id}/add/scan/{index}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> AddScanToProtocol([FromRoute] Guid id, [FromRoute] int index, [FromBody] ScanSchema.Scan scan, CancellationToken cancel)
    {
        await scan.InsertAndBindProtocolToDbAsync(id, index, db, cancel);

        return Ok();
    }
    [HttpPost("{id}/add/scan/last")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> AddScanToProtocolLast([FromRoute] Guid id, [FromBody] ScanSchema.Scan scan, CancellationToken cancel)
    {
        await scan.InsertAndBindProtocolAsLastToDbAsync(id, db, cancel);

        return Ok();
    }

    [HttpPost("copy/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpHQLProtocol))]
    public async Task<IActionResult> CopyProtocol([FromRoute] Guid id, CancellationToken cancel)
    {
        var protocol = await db.Protocol.Protocols.FindAsync(id, cancel);

        if (protocol == null)
        {
            return NotFound();
        }

        var copy = await protocol.CopyAsync(Guid.NewGuid(), db, cancel);

        return Ok(copy);
    }
    [HttpPut]
    public async Task<IActionResult> UpdateProtocol([FromBody] HttpHQLProtocol httpHqlProtocol, CancellationToken cancel)
    {
        if ((await db.Protocol.Protocols.FindAsync(httpHqlProtocol.Id, cancel)) == null)
        {
            return NotFound();
        }
        var protocol = httpHqlProtocol.ToProtocol();
        await protocol.UpdateDbAsync(db, cancel);
        return Ok();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteProtocol([FromRoute] Guid id, CancellationToken cancel)
    {
        var protocol = await db.Protocol.Protocols.FindAsync(id, cancel);

        if (protocol == null)
        {
            return NotFound();
        }

        await protocol.FullDeleteDbAsync(db, cancel);

        return Ok();
    }

    [HttpDelete("template/{id}")]
    public async Task<IActionResult> DeleteProtocolTemplate([FromRoute] Guid id, CancellationToken cancel)
    {
        var protocol = await db.Protocol.ProtocolTemplates.FindAsync(id, cancel);

        if (protocol == null)
        {
            return NotFound();
        }

        await protocol.FullDeleteAsync(db, cancel);

        return Ok();
    }
}

