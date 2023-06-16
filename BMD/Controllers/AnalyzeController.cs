using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using DataModel.Types;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.PatientSchema;
using static DataModel.StudySchema;


namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AnalyzeController : ControllerBase
{
    private readonly BmdDb db;

    public AnalyzeController(BmdDb db)
    {
        this.db = db;
    }

    public record HttpAnalyze
    {
        public required Guid Id { get; init; }
        public required DataModel.Types.AnalyzeType Type { get; init; }
        public string? Result { get; set; }
    }

    private HttpAnalyze ParseAnalyze(AnalysisSchema.Analysis analysis, AnalysisSchema.AnalysisResult? analysisResult)
        => new HttpAnalyze
        {
            Id = analysis.Id,
            Type = Enum.Parse<DataModel.Types.AnalyzeType>(analysis.Type),
            Result = analysisResult == null ? null : analysisResult.Result
        };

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
        var result = await db.Analysis.AnalysisResults.FindAsync(id, cancel);

        return Ok(ParseAnalyze(analyze, result));
    }

    [HttpPost("filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<HttpAnalyze[]>))]
    public async Task<IActionResult> Filter(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var listToFilter =
                from analysis in db.Analysis.Analyses
                join res in db.Analysis.AnalysisResults on analysis.Id equals res.Id into r
                from optionalRes in r.DefaultIfEmpty()
                select ParseAnalyze(analysis, optionalRes);

            return await ControllerTool.FilterMethod(reader, listToFilter, null, cancel);
        }
    }

    [HttpPost("{id}/{analyzeType}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpAnalyze))]
    public async Task<IActionResult> AddAnalyze([FromRoute] Guid id, [FromRoute] AnalyzeType analyzeType, CancellationToken cancel)
    {
        var analyze = new AnalysisSchema.Analysis
        {
            Id = id,
            Type = analyzeType.ToString()
        };
        await analyze.InsertToDbAsync(db, cancel);
        return Ok(ParseAnalyze(analyze, null));
    }

    [HttpPut("{id}/{analyzeType}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> UpdateAnalyze([FromRoute] Guid id, [FromRoute] AnalyzeType analyzeType, CancellationToken cancel)
    {
        var analyze = new AnalysisSchema.Analysis
        {
            Id = id,
            Type = analyzeType.ToString()
        };
        await analyze.UpdateDbAsync(db, cancel);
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

