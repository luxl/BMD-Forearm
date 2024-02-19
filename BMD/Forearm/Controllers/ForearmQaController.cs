using BMD.Forearm.QA;
using BMD.Forearm.Scan;
using DataModel;
using DataModel.Types.Scan;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Forearm.Controller;

[ApiController]
[Route("api/[controller]")]
public class ForearmQaController(ForearmQaService forearmQa) : ControllerBase
{
    [HttpPost("{qaId:guid}/scan")]
    public async Task<IActionResult> StartQaScan(Guid qaId, CancellationToken cancellationToken)
    {
        var scanId = await forearmQa.StartQACapture(qaId, cancellationToken);
        return Ok(scanId);
    }

    [HttpPost("{qaId:guid}/calc")]
    public async Task<IActionResult> CalcQa(Guid qaId, CancellationToken cancellationToken)
    {
        await forearmQa.StartQACalc(qaId, cancellationToken);
        return Ok();
    }
}
