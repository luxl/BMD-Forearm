using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
namespace BMD.Controllers.QualityAssurance;

public static class QualityAssuranceControllerHelper
{
    public static FileStream CreateFile(string path) => File.Create(path);
}

[ApiController]
[Route("api/qa")]
public class QualityAssuranceController(BmdDb db) : ControllerBase
{
    [HttpPost("save/report")]
    public async Task<IActionResult> SaveReport(CancellationToken cancel)
    {
        var body = Request.Body;
        
        var saveDir = await db.System.DefaultSettings.Select(s => s.QaLogSavePath).SingleAsync(cancel);

        var path = Path.Combine(saveDir,DateTimeOffset.Now.ToString("yyyy-MM-dd-hhmmss"));

        using var fileStream = QualityAssuranceControllerHelper.CreateFile(path);
        await body.CopyToAsync(fileStream,cancel);
        return Ok();
    }
}

