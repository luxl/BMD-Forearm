using BMD.Forearm.QA;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Forearm.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ForearmFlatFieldController(FlatFieldService flatFieldService): ControllerBase
{
    // start flat field scan
    [HttpPost("{scanId}/start")]
    public async Task<IActionResult> StartFlatFieldScan(Guid scanId, CancellationToken cancellationToken)
    {
        await flatFieldService.StartFlatFieldScan(scanId, cancellationToken);
        return Ok();
    }
    
    // stop flat field scan
    [HttpPost("{scanId}/stop")]
    public async Task<IActionResult> StopFlatFieldScan(Guid scanId, CancellationToken cancellationToken)
    {
        await flatFieldService.StopFlatFieldScan(scanId, cancellationToken);
        return Ok();
    }
    
    // reset to default flat field data
    [HttpPost("reset")]
    public async Task<IActionResult> ResetToDefaultFlatFieldData(CancellationToken cancellationToken)
    {
        await flatFieldService.ResetToDefaultFieldScanData();
        return Ok();
    }
    
    // get current flat field scan state
    [HttpGet("{scanId}/state")]
    public IActionResult GetFlatFieldScanState(Guid scanId)
    {
        return Ok(flatFieldService.CurrentState);
    }
    
}