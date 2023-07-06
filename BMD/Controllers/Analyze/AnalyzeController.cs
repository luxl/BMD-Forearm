using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using DataModel.Types;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.PatientSchema;
using static DataModel.StudySchema;


namespace BMD.Controllers.Analyze;

[ApiController]
[Route("api/[controller]")]
public class AnalyzeController : ControllerBase
{
    private readonly BmdDb db;

    public AnalyzeController(BmdDb db)
    {
        this.db = db;
    }

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpAnalyze))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetAnalyze([FromRoute] Guid id, CancellationToken cancel)
    {
        var analyze = await db.Analysis.Analyses.FindAsync(id, cancel);

        if (analyze == null)
        {
            return NotFound();
        }

        var result = await db.Analysis.Analyses.Where(a => a.Id == id).GetHttpAnalyze(db).SingleAsync(cancel);

        return Ok(result);
    }

    [HttpPost("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<HttpAnalyze[]>))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var listToFilter = db.Analysis.Analyses.GetHttpAnalyze(db);

            return await ControllerTool.FilterMethod(reader, listToFilter, null, cancel);
        }
    }

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpAnalyze))]
    public async Task<IActionResult> AddAnalyze([FromBody] AnalysisSchema.Analysis analysis, CancellationToken cancel)
    {
        await analysis.InsertToDbAsync(db, cancel);
        return Ok(analysis.ToHttpAnalyze(null,null));
    }

    [HttpPut]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> UpdateAnalyze([FromBody] AnalysisSchema.Analysis analysis, CancellationToken cancel)
    {
        if ((await db.Analysis.Analyses.FindAsync(analysis.Id, cancel)) == null)
        {
            return NotFound();
        }

        await analysis.UpdateDbAsync(db, cancel);
        return Ok();
    }

    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> DeleteAnalyze([FromRoute] Guid id, CancellationToken cancel)
    {
        var res = await db.Analysis.Analyses.FindAsync(id, cancel);

        if (res == null)
        {
            return NotFound();
        }
        await res.FullDeleteDbAsync(db, cancel);
        return Ok();
    }

    [HttpPost("{id}/result")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> UploadAnalyzeResult([FromRoute] Guid id, [FromBody] string resultJson, CancellationToken cancel)
    {
        var analyzeResult = new AnalysisSchema.AnalysisResult
        {
            Id = id,
            Result = resultJson
        };
        await analyzeResult.InsertToDbAsync(db, cancel);
        return Ok();
    }

    [HttpPut("{id}/result")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> UpdateAnalyzeResult([FromRoute] Guid id, [FromBody] string resultJson, CancellationToken cancel)
    {
        if ((await db.Analysis.AnalysisResults.FindAsync(id, cancel)) == null)
        {
            return NotFound();
        }

        var analyzeResult = new AnalysisSchema.AnalysisResult
        {
            Id = id,
            Result = resultJson
        };
        await analyzeResult.UpdateDbAsync(db, cancel);
        return Ok();
    }

    [HttpDelete("{id}/result")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> DeleteAnalyzeResult([FromRoute] Guid id, CancellationToken cancel)
    {
        var res = await db.Analysis.AnalysisResults.FindAsync(id, cancel);

        if (res == null)
        {
            return NotFound();
        }
        await res.DeleteDbAsync(db, cancel);
        return Ok();
    }
}

