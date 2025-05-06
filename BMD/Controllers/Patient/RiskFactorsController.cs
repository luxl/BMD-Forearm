using System.Text.Json;
using Database.Migrations._0._0._0._0._202503;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Controllers.Patient;

[ApiController]
[Route("api/[controller]")]
public class RiskFactorsController(BmdDb db, ILogger<RiskFactorsController> logger): ControllerBase
{
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbRiskFactorsV1))]
    public async Task<IActionResult> GetRiskFactorsById([FromRoute] Guid id, CancellationToken token)
    {
        var riskFactorString = await db.GetTable<PatientSchema.RiskFactor>().Where(s => s.Id == id).Select(s => s.RiskFactors).SingleAsync(token);
        var riskFactors = JsonSerializer.Deserialize<DbRiskFactors>(riskFactorString, new JsonSerializerOptions(){PropertyNamingPolicy = null} );
        return Ok(riskFactors);
    }
}