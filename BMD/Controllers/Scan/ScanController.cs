using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.ScanSchema;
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
            join ssm in db.Scan.ScanScanModes on scan.Id equals ssm.ScanId into ssms
            from scanScanMode in ssms.DefaultIfEmpty()
            join sm in db.Scan.ScanModes on scanScanMode.ScanModeId equals sm.Id into sms
            from scanMode in sms.DefaultIfEmpty()
            select scan.ToHttpScan(scanMode,scanResult);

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
    public async Task<IActionResult> AddScan([FromBody] ScanSchema.Scan scan, CancellationToken cancel)
    {
        await scan.InsertToDbAsync(db, cancel);
        var mode = scan.FinalScanModeId == null ? null : await db.Scan.ScanModes.FindAsync(scan.FinalScanModeId.Value, cancel);

        return Ok(scan.ToHttpScan(mode,null));
    }

    [HttpPut]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScan))]
    public async Task<IActionResult> UpdateScan([FromBody] ScanSchema.Scan scan, CancellationToken cancel)
    {
        if ((await db.Scan.Scans.FindAsync(scan.Id, cancel)) == null)
        {
            return NotFound();
        }

        await scan.UpdateDbAsync(db, cancel);
        var mode = scan.FinalScanModeId == null ? null : await db.Scan.ScanModes.FindAsync(scan.FinalScanModeId.Value, cancel);

        return Ok(scan.ToHttpScan(mode,null));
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

    [HttpGet("{scanId}/mode")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanSchema.ScanMode[]))]
    public async Task<IActionResult> GetScanParamTemplates([FromRoute] Guid scanId, CancellationToken cancel)
    {
        var scan = await db.Scan.Scans.FindAsync(scanId, cancel);

        if(scan == null)
        {
            return NotFound();
        }

        var modes = await scan.ModesAsync(db, cancel);

        return Ok(modes);
    }

    [HttpPost("{scanId}/mode")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanSchema.ScanMode))]
    public async Task<IActionResult> AddScanParamTemplate([FromRoute] Guid scanId, [FromBody] ScanSchema.ScanMode scanMode, CancellationToken cancel)
    {
        await scanMode.InsertToAndBindToScanDbAsync(scanId, db, cancel);

        return Ok(scanMode);
    }

    [HttpPut("{scanId}/mode")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanSchema.ScanMode))]
    public async Task<IActionResult> UpdateScanParamTemplate([FromRoute] Guid scanId, [FromBody] ScanSchema.ScanMode scanMode, CancellationToken cancel)
    {
        var scan = await db.Scan.Scans.FindAsync(scanId, cancel);
        var checkMode = await db.Scan.ScanScanModes.FindAsync(scanMode.Id, scanId, cancel);
        if (scan == null || checkMode == null)
        {
            return NotFound();
        }

        await scanMode.UpdateDbAsync(db, cancel);

        return Ok(scanMode);
    }

    [HttpDelete("{scanId}/mode/{modeId}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> DeleteScanParamTemplate([FromRoute] Guid scanId, [FromRoute] Guid modeId, CancellationToken cancel)
    {
        var scan = await db.Scan.Scans.FindAsync(scanId, cancel);
        var checkMode = await db.Scan.ScanScanModes.FindAsync(modeId, scanId, cancel);
        if (scan == null || checkMode == null)
        {
            return NotFound();
        }

        await scan.DeleteScanModeAsync(modeId, db, cancel);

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


