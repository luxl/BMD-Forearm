using BMDControlClient;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Scan.Controller;

[ApiController]
[Route("/api/scan")]
public class ScanFlowController: ControllerBase
{
    private readonly ScanControlService _scanControlService;

    public ScanFlowController(ScanControlService scanControlService)
    {
        _scanControlService = scanControlService;
    }

    [HttpPost("{scanId:guid}/start")]
    public void StartScan(Guid scanId)
    {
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

    [HttpPost("{scanId:guid}/pause")]
    public void PauseScan(Guid scanId)
    {
        _scanControlService.PauseCurrentScan(scanId);
    }

    [HttpPost("{scanId:guid}/resume")]
    public void ResumeScan(Guid scanId)
    {
        _scanControlService.ResumeCurrentScan(scanId);
    }

    [HttpPost("{scanId:guid}/stop")]
    public void StopScan(Guid scanId)
    {
        _scanControlService.StopCurrentScan(scanId);
    }
}