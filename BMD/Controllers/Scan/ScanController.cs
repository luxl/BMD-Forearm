using BMD.Activation;
using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.PatientSchema;
using static DataModel.ProtocolSchema;
using static DataModel.ScanSchema;
using static DataModel.StudySchema;


namespace BMD.Controllers.Scan;

[ApiController]
[Route("api/[controller]")]

public class ScanController(BmdDb db) : ControllerBase
{
    private IQueryable<HttpScan> GetHttpScans() => db.Scan.Scans.GetHttpScans(db);

    private Task<HttpScan> GetHttpScanByIdAsync(Guid id, CancellationToken cancel = default) => db.Scan.Scans.Where(s => s.Id == id).GetHttpScans(db).SingleAsync(cancel);

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScan))]
    public async Task<IActionResult> GetScan([FromRoute] Guid id, CancellationToken cancel)
    {
        var scan = await db.Scan.Scans.FindAsync(id, cancel);
        if (scan == null)
        {
            return NotFound();
        }
        return Ok(await GetHttpScanByIdAsync(scan.Id, cancel));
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

    [ActivationAuthorization]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScan))]
    public async Task<IActionResult> AddScan([FromBody] ScanSchema.Scan scan, CancellationToken cancel)
    {
        try
        {
            using var transaction = await db.BeginTransactionAsync(cancel);

            await scan.InsertToDbAsync(db, cancel);
            var mode = scan.FinalScanModeId == null ? null : await db.Scan.ScanModes.FindAsync(scan.FinalScanModeId.Value, cancel);
            var result = scan.ToHttpScan(mode, null, null, null);
            await transaction.CommitAsync(cancel);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return Problem(ex.Message);
        }
    }

    [ActivationAuthorization]
    [HttpPut]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScan))]
    public async Task<IActionResult> UpdateScan([FromBody] ScanSchema.Scan scan, CancellationToken cancel)
    {
        try
        {
            if ((await db.Scan.Scans.FindAsync(scan.Id, cancel)) == null)
            {
                return NotFound();
            }

            using var transaction = await db.BeginTransactionAsync(cancel);

            await scan.UpdateDbAsync(db, cancel);
            var mode = scan.FinalScanModeId == null ? null : await db.Scan.ScanModes.FindAsync(scan.FinalScanModeId.Value, cancel);

            var result = scan.ToHttpScan(mode, null, null, null);
            await transaction.CommitAsync(cancel);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return Problem(ex.Message);
        }
    }

    [ActivationAuthorization]
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> DeleteScan([FromRoute] Guid id, CancellationToken cancel)
    {
        var scan = await db.Scan.Scans.FindAsync(id, cancel);

        if (scan == null)
        {
            return NotFound();
        }
        using var transaction = await db.BeginTransactionAsync(cancel);

        await scan.FullDeleteDbAsync(db, cancel);
        await transaction.CommitAsync(cancel);

        return Ok();
    }

    [HttpGet("{scanId}/mode")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanSchema.ScanMode[]))]
    public async Task<IActionResult> GetScanParamTemplates([FromRoute] Guid scanId, CancellationToken cancel)
    {
        var scan = await db.Scan.Scans.FindAsync(scanId, cancel);

        if (scan == null)
        {
            return NotFound();
        }

        var modes = await scan.ModesAsync(db, cancel);

        return Ok(modes);
    }

    [ActivationAuthorization]
    [HttpPost("{scanId}/mode")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanSchema.ScanMode))]
    public async Task<IActionResult> AddScanParamTemplate([FromRoute] Guid scanId, [FromBody] ScanSchema.ScanMode scanMode, CancellationToken cancel)
    {
        using var transaction = await db.BeginTransactionAsync(cancel);

        await scanMode.InsertToAndBindToScanDbAsync(scanId, db, cancel);
        await transaction.CommitAsync(cancel);

        return Ok(scanMode);
    }

    [ActivationAuthorization]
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
        using var transaction = await db.BeginTransactionAsync(cancel);

        await scanMode.UpdateDbAsync(db, cancel);
        await transaction.CommitAsync(cancel);

        return Ok(scanMode);
    }

    [ActivationAuthorization]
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
        using var transaction = await db.BeginTransactionAsync(cancel);

        await scan.DeleteScanModeAsync(modeId, db, cancel);
        await transaction.CommitAsync(cancel);

        return Ok();
    }

    [HttpGet("{id}/result")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void GetScanResult([FromRoute] Guid id, CancellationToken cancel)
    {
        // TODO
        throw new NotImplementedException();
    }

    [ActivationAuthorization]
    [HttpPost("{id}/result")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void AddScanResult([FromRoute] Guid id, [FromBody] string result, CancellationToken cancel)
    {
        // TODO
        throw new NotImplementedException();
    }
}


