using DataModel;
using Microsoft.AspNetCore.Mvc;
using System.Linq.Dynamic.Core;
using System.Text;
using static DataModel.PatientSchema;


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

    [HttpGet("{id}")]
    public async Task<AnalysisSchema.Analysis> GetAnalyze([FromRoute] Guid id, CancellationToken cancel)
    {
        var analyze = await db.Analysis.Analyses.FindAsync(id, cancel);

        return analyze;
    }


}

