using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.PatientSchema;
using static DataModel.StudySchema;


namespace BMD.Controllers.Scan;

[ApiController]
[Route("api/[controller]")]

public class ScanController : ControllerBase
{
    private readonly BmdDb db;

    public ScanController(BmdDb db)
    {
        this.db = db;
    }

    private IQueryable<HttpScan> GetHttpScans(IQueryable<ScanSchema.Scan> scanQuery)
    {
        var fullInfo =
            from scan in scanQuery
            join sr in db.Scan.ScanResults on scan.Id equals sr.Id into srg
            from scanResult in srg.DefaultIfEmpty()
            select scan.ToHttpScan(scanResult);

        return fullInfo;
    }
    private IQueryable<HttpScan> GetHttpScans() => GetHttpScans(db.Scan.Scans);

    private Task<HttpScan> GetHttpScanById(Guid id, CancellationToken cancel = default) => GetHttpScans(db.Scan.Scans.Where(s => s.Id == id)).SingleAsync(cancel);

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScan))]
    public async Task<IActionResult> GetScan([FromRoute] Guid id, CancellationToken cancel)
    {
        var scan = await db.Scan.Scans.FindAsync(id, cancel);
        if (scan == null)
        {
            return NotFound();
        }
        return Ok(await GetHttpScanById(scan.Id, cancel));
    }

    [HttpPost("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<HttpScan[]>))]
    [ProducesResponseType(StatusCodes.Status400BadRequest, Type = typeof(string))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var listToFilter = await GetHttpScans().ToArrayAsync();

            return await ControllerTool.FilterMethod(reader, listToFilter.AsQueryable(), fl => fl.OrderByDescending(f => f.ScanType), cancel);
        }
    }

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScan))]
    public async Task<IActionResult> AddScan([FromBody] HttpScan httpScan, CancellationToken cancel)
    {
        var scan = httpScan.ToScan();
        await scan.InsertToDbAsync(db, cancel);

        return Ok(scan.ToHttpScan(null));
    }

    [HttpPut]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScan))]
    public async Task<IActionResult> UpdateScan([FromBody] HttpScan httpScan, CancellationToken cancel)
    {
        if ((await db.Scan.Scans.FindAsync(httpScan.Id, cancel)) == null)
        {
            return NotFound();
        }

        var upscan = httpScan.ToScan();
        await upscan.UpdateDbAsync(db, cancel);

        return Ok(upscan.ToHttpScan(null));
    }

    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> DeleteScan([FromRoute] Guid id, CancellationToken cancel)
    {
        var scan = await db.Scan.Scans.FindAsync(id,cancel);

        if(scan == null)
        {
            return NotFound();
        }

        await scan.FullDeleteDbAsync(db, cancel);

        return Ok();
    }

    [HttpGet("/param/template")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanSchema.ScanParamTemplate[]))]
    public async Task<IActionResult> GetScanParamTemplates(CancellationToken cancel)
    {
        var tems = await db.Scan.ScanParamTemplates.ToArrayAsync(cancel);
        return Ok(tems);
    }

    [HttpPost("/param/template")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanSchema.ScanParamTemplate))]
    public async Task<IActionResult> AddScanParamTemplate([FromBody] ScanSchema.ScanParamTemplate scanParamTemplate, CancellationToken cancel)
    {
        await scanParamTemplate.InsertToDbAsync(db, cancel);

        return Ok(scanParamTemplate);
    }

    [HttpPut("/param/template")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanSchema.ScanParamTemplate))]
    public async Task<IActionResult> UpdateScanParamTemplate([FromBody] ScanSchema.ScanParamTemplate scanParamTemplate, CancellationToken cancel)
    {
        if ((await db.Scan.ScanParamTemplates.FindAsync(scanParamTemplate.Id, cancel)) == null)
        {
            return NotFound();
        }

        await scanParamTemplate.UpdateDbAsync(db, cancel);

        return Ok(scanParamTemplate);
    }

    [HttpDelete("/param/template/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> DeleteScanParamTemplate([FromRoute] Guid id, CancellationToken cancel)
    {
        var scanParamTemplate = await db.Scan.ScanParamTemplates.FindAsync(id, cancel);

        if (scanParamTemplate == null)
        {
            return NotFound();
        }

        await scanParamTemplate.DeleteDbAsync(db, cancel);

        return Ok();
    }

    [HttpGet("{id}/result")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void GetScanResult([FromRoute] Guid id, CancellationToken cancel)
    {
        // TODO
        throw new NotImplementedException();
    }

    [HttpPost("{id}/result")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void AddScanResult([FromRoute] Guid id,[FromBody] string result, CancellationToken cancel)
    {
        // TODO
        throw new NotImplementedException();
    }
}


