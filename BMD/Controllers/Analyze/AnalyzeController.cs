using BMD.Activation;
using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.AnalysisSchema;
using static DataModel.PatientSchema;
using static DataModel.ProcessSchema;
using static DataModel.StudySchema;


namespace BMD.Controllers.Analyze;

[ApiController]
[Route("api/[controller]")]
public class AnalyzeController(BmdDb db) : ControllerBase
{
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
        using StreamReader reader = new(Request.Body, Encoding.UTF8);
        var listToFilter = db.Analysis.Analyses.GetHttpAnalyze(db);

        return await ControllerTool.FilterMethod(reader, listToFilter, null, cancel);
    }

    //TODO
    [HttpGet("patient/{patientId}/history")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpPatientAnalyzeHistory))]
    public async Task<IActionResult> GetPatientAnalyzeHistory([FromRoute] Guid patientId, CancellationToken cancel)
    {
        var res = await db.Patient.Patients.GetHttpPatientAnalyzeHistory(patientId, db, cancel);
        return Ok(res);
    }

    [HttpGet("study/{studyId}/results")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScanAnalyzeResult[]))]
    public async Task<IActionResult> GetStyudyAnalyzeResults([FromRoute] Guid studyId, CancellationToken cancel)
    {
        var res = await db.Study.Studies.GetHttpStudyAnalyzeResults(studyId, db, cancel);
        return Ok(res);
    }

    [ActivationAuthorization]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpAnalyze))]
    public async Task<IActionResult> AddAnalyze([FromBody] AnalysisSchema.Analysis analysis, CancellationToken cancel)
    {
        try
        {
            using var transaction = await db.BeginTransactionAsync(cancel);

            await analysis.InsertToDbAsync(db, cancel);
            var ap = await analysis.InitProcess(db, cancel);
            var p = await ap.GetProcess(db, cancel);
            await transaction.CommitAsync(cancel);
            return Ok(analysis.ToHttpAnalyze(ap.ToHttpAnalyzeProcess(p), null));
        }
        catch (Exception ex)
        {
            return Problem(ex.Message);
        }
    }

    [ActivationAuthorization]
    [HttpPut]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> UpdateAnalyze([FromBody] AnalysisSchema.Analysis analysis, CancellationToken cancel)
    {
        if ((await db.Analysis.Analyses.FindAsync(analysis.Id, cancel)) == null)
        {
            return NotFound();
        }

        using var transaction = await db.BeginTransactionAsync(cancel);

        await analysis.UpdateDbAsync(db, cancel);
        var ap = await analysis.GetAnalisisProcess(db, cancel);
        await ap.UpdateStatusAsync("Update", db, cancel);
        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpPut("{id}/cancel")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> CancelAnalyze([FromRoute] Guid id, CancellationToken cancel)
    {
        var analisis = await db.Analysis.Analyses.FindAsync(id, cancel);

        if (analisis == null)
        {
            return NotFound();
        }

        var proc = await db.Process.AnalysisProcesses.FindByAnalysisId(id).SingleAsync(cancel);
        using var transaction = await db.BeginTransactionAsync(cancel);
        if (proc == null)
        {
            var analysisProcesses = await analisis.InitProcess(db, cancel);
            await analysisProcesses.SetCancelAsync(db, cancel);
        }
        else
        {
            var p = await proc.GetProcess(db, cancel);
            await p.SetCancelAsync(db, cancel);
        }
        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpPut("{id}/end")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> EndAnalyze([FromRoute] Guid id, CancellationToken cancel)
    {
        var analisis = await db.Analysis.Analyses.FindAsync(id, cancel);

        if (analisis == null)
        {
            return NotFound();
        }

        var proc = await db.Process.AnalysisProcesses.FindByAnalysisId(id).SingleAsync(cancel);
        using var transaction = await db.BeginTransactionAsync(cancel);
        if (proc == null)
        {
            var analysisProcesses = await analisis.InitProcess(db, cancel);
            await analysisProcesses.SetFinishedAsync(db, cancel);
        }
        else
        {
            await proc.SetFinishedAsync(db, cancel);
        }
        await transaction.CommitAsync(cancel);
        return Ok();
    }

    [ActivationAuthorization]
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> DeleteAnalyze([FromRoute] Guid id, CancellationToken cancel)
    {
        var res = await db.Analysis.Analyses.FindAsync(id, cancel);

        if (res == null)
        {
            return NotFound();
        }
        using var transaction = await db.BeginTransactionAsync(cancel);

        await res.FullDeleteDbAsync(db, cancel);
        await transaction.CommitAsync(cancel);

        return Ok();
    }

    [ActivationAuthorization]
    [HttpPost("{id}/result")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> UploadAnalyzeResult([FromRoute] Guid id, [FromBody] string resultJson, CancellationToken cancel)
    {
        var analyzeResult = new AnalysisSchema.AnalysisResult
        {
            Id = id,
            Result = resultJson
        };
        using var transaction = await db.BeginTransactionAsync(cancel);

        await analyzeResult.InsertToDbAsync(db, cancel);

        var ap = await db.Process.AnalysisProcesses.FindByAnalysisId(id).SingleAsync(cancel);
        await ap.UpdateStatusAsync("Submit Result", db, cancel);
        await transaction.CommitAsync(cancel);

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
        using var transaction = await db.BeginTransactionAsync(cancel);

        await analyzeResult.UpdateDbAsync(db, cancel);

        var ap = await db.Process.AnalysisProcesses.FindByAnalysisId(id).SingleAsync(cancel);
        await ap.UpdateStatusAsync("Update Result", db, cancel);
        await transaction.CommitAsync(cancel);

        return Ok();
    }

    [ActivationAuthorization]
    [HttpDelete("{id}/result")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public async Task<IActionResult> DeleteAnalyzeResult([FromRoute] Guid id, CancellationToken cancel)
    {
        var res = await db.Analysis.AnalysisResults.FindAsync(id, cancel);

        if (res == null)
        {
            return NotFound();
        }
        using var transaction = await db.BeginTransactionAsync(cancel);

        await res.DeleteDbAsync(db, cancel);
        await transaction.CommitAsync(cancel);

        return Ok();
    }
}

