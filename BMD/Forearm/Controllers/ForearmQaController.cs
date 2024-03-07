using BMD.Forearm.QA;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Forearm.Controller;

[ApiController]
[Route("api/[controller]")]
public class ForearmQaController(ForearmQaService forearmQa) : ControllerBase
{
    [HttpGet("last")]
    public async Task<IActionResult> GetLastQa(CancellationToken cancellationToken)
    {
        return Ok(await forearmQa.GetLastQa(cancellationToken));
    }

    [HttpPost("{qaId:guid}/scan")]
    public async Task<IActionResult> StartQaScan(Guid qaId, CancellationToken cancellationToken)
    {
        var scanId = await forearmQa.StartQACapture(qaId, cancellationToken);
        return Ok(scanId);
    }

    [HttpPost("{qaId:guid}/calc")]
    public async Task<IActionResult> CalcQa(Guid qaId, CancellationToken cancellationToken)
    {
        await forearmQa.StartQACalculate(qaId, cancellationToken);
        return Ok();
    }
}
