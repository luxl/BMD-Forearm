using Microsoft.AspNetCore.Mvc;

namespace BMD.Scan.Controller;

[ApiController]
[Route("/api/scan-flow")]
public class ScanFlowController: ControllerBase
{
    private readonly ScanControlService _scanControlService;

    public ScanFlowController(ScanControlService scanControlService)
    {
        _scanControlService = scanControlService;
    }

    [HttpPost("start")]
    public async Task StartScan()
    {
        
    }

    [HttpPost("pause")]
    public async Task PauseScan()
    {
        
    }

    [HttpPost("resume")]
    public async Task ResumeScan()
    {
        
    }

    [HttpPost("stop")]
    public async Task StopScan()
    {
        
    }
}