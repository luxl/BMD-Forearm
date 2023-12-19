using BMD.Activation;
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

    private IQueryable<ProtocolSchema.Protocol> ProtocolTemplateQuery(IEnumerable<Guid> templateIds) =>
        from t in templateIds.AsQueryable()
        join p in db.Protocol.Protocols on t equals p.Id into pg
        from protocol in pg.DefaultIfEmpty()
        select protocol;

    private IQueryable<ProtocolSchema.Protocol> DisplayableProtocolTemplateQuery() =>
        from t in db.Protocol.DisplayableProtocolTemplates
        join p in db.Protocol.Protocols on t.Id equals p.Id into pg
        from protocol in pg.DefaultIfEmpty()
        select protocol;

    [HttpGet("template")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpHQLProtocol[]))]
    public async Task<IActionResult> GetDisplayableTemplates(CancellationToken cancel)
    {
        var templateQuery = DisplayableProtocolTemplateQuery();
        var result = await templateQuery.OrderBy(p => p.Name).GetHttpProtocols(db).ToArrayAsync(cancel);
        return Ok(result);
    }

    [HttpPost("template/filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<HttpHQLProtocol[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> DisplayableTemplatesFilter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var templateQuery = DisplayableProtocolTemplateQuery();
            var listToFilter = await templateQuery.GetHttpProtocols(db).ToArrayAsync();
            return await ControllerTool.FilterMethod(reader, listToFilter.AsQueryable(), q => q.OrderBy(p => p.Name), cancel);
        }
    }

    //NEED FIX
    /*    [HttpPost("add")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpHQLProtocol))]
        public async Task<IActionResult> AddProtocol([FromBody] HttpHQLProtocol httpHqlProtocol, CancellationToken cancel)
        {
            var protocol = httpHqlProtocol.ToProtocol();

            using var transaction = await db.BeginTransactionAsync(cancel);

            await protocol.InsertToDbAsync(db, cancel);
            await transaction.CommitAsync(cancel);
            return Ok(protocol.ToHttpProtocol(null));
        }*/
    /*
        [HttpPost("template/add")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(Guid))]
        public async Task<IActionResult> AddProtocolTemplate([FromBody] HttpHQLProtocol httpHqlProtocol, CancellationToken cancel)
        {
            var protocol = httpHqlProtocol.ToProtocol();
            using var transaction = await db.BeginTransactionAsync(cancel);

            var templateId = await protocol.AddToTemplateAsync(db, cancel);
            await transaction.CommitAsync(cancel);
            return Ok(templateId);
        }

        [HttpPost("template/update")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(Guid))]
        public async Task<IActionResult> UpdateProtocolTemplate([FromBody] HttpHQLProtocol httpHqlProtocol, CancellationToken cancel)
        {
            var protocol = httpHqlProtocol.ToProtocol().FullDeleteDbAsync();
            using var transaction = await db.BeginTransactionAsync(cancel);

            var templateId = await protocol.AddToTemplateAsync(db, cancel);
            await transaction.CommitAsync(cancel);
            return Ok(templateId);
        }*/


    [ActivationAuthorization]
    [HttpPost("{id}/add/scan/{index}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> AddScanToProtocol([FromRoute] Guid id, [FromRoute] int index, [FromBody] ScanSchema.Scan scan, CancellationToken cancel)
    {
        using var transaction = await db.BeginTransactionAsync(cancel);

        await scan.InsertAndBindProtocolToDbAsync(id, index, db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpPost("{id}/add/scan/last")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> AddScanToProtocolLast([FromRoute] Guid id, [FromBody] ScanSchema.Scan scan, CancellationToken cancel)
    {
        using var transaction = await db.BeginTransactionAsync(cancel);

        await scan.InsertAndBindProtocolAsLastToDbAsync(id, db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpPost("copy/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpHQLProtocol))]
    public async Task<IActionResult> CopyProtocol([FromRoute] Guid id, CancellationToken cancel)
    {
        var protocol = await db.Protocol.Protocols.FindAsync(id, cancel);

        if (protocol == null)
        {
            return NotFound();
        }
        using var transaction = await db.BeginTransactionAsync(cancel);

        var copy = await protocol.CopyAsync(Guid.NewGuid(), db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok(copy);
    }

    [ActivationAuthorization]
    [HttpPut]
    public async Task<IActionResult> UpdateProtocol([FromBody] HttpHQLProtocol httpHqlProtocol, CancellationToken cancel)
    {
        if ((await db.Protocol.Protocols.FindAsync(httpHqlProtocol.Id, cancel)) == null)
        {
            return NotFound();
        }
        var protocol = httpHqlProtocol.ToProtocol();
        using var transaction = await db.BeginTransactionAsync(cancel);

        await protocol.UpdateDbAsync(db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteProtocol([FromRoute] Guid id, CancellationToken cancel)
    {
        var protocol = await db.Protocol.Protocols.FindAsync(id, cancel);

        if (protocol == null)
        {
            return NotFound();
        }
        using var transaction = await db.BeginTransactionAsync(cancel);

        await protocol.FullDeleteDbAsync(db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpDelete("template/{id}")]
    public async Task<IActionResult> DeleteCustomProtocolTemplate([FromRoute] Guid id, CancellationToken cancel)
    {
        var protocol = await db.Protocol.CustomProtocolTemplates.FindAsync(id, cancel);

        if (protocol == null)
        {
            return NotFound();
        }
        using var transaction = await db.BeginTransactionAsync(cancel);

        await protocol.FullDeleteAsync(db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [HttpGet("{id}/report-template")]
    public async Task<IActionResult> GetProtocolReportTemplate([FromRoute] Guid id, CancellationToken cancel)
    {
        var protocol = await db.Protocol.Protocols.FindAsync(id,cancel);

        if (protocol == null) 
        { 
            return NotFound(nameof(protocol));
        }
        var result = await protocol.GetReportTemplate(db,cancel);

        return Ok(result.TemplateJson);
    }
}
