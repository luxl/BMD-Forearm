using BMDControlClient;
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
    public void StartScan()
    {
        var scanId = Guid.Parse("7ce2d8c6-671e-41f1-9987-711c50abf711");
        var scanReq = new StartScanReq
        {
            ScanId = scanId.ToString(),
            ScanWidth = 180,
            ScanLength = 180,
            TubeVoltage = 100,
            TubeCurrent = 4
        };
        _scanControlService.StartScan(scanId, scanReq);
    }

    [HttpPost("pause")]
    public void PauseScan()
    {
        var scanId = Guid.Parse("7ce2d8c6-671e-41f1-9987-711c50abf711");
        _scanControlService.PauseCurrentScan(scanId);
    }

    [HttpPost("resume")]
    public void ResumeScan()
    {
        var scanId = Guid.Parse("7ce2d8c6-671e-41f1-9987-711c50abf711");
        _scanControlService.ResumeCurrentScan(scanId);
    }

    [HttpPost("stop")]
    public void StopScan()
    {
        var scanId = Guid.Parse("7ce2d8c6-671e-41f1-9987-711c50abf711");
        _scanControlService.StopCurrentScan(scanId);
    }
}