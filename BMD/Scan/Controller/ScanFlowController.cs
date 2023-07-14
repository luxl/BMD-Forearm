using BMDControlClient;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Scan.Controller;

[ApiController]
[Route("/api/scan")]
public class ScanFlowController: ControllerBase
{
    private readonly IScanFlow _scanControlService;

    public ScanFlowController(IScanFlow scanControlService)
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
            ScanLength = 380,
            TubeVoltage = 100,
            TubeCurrent = 4
        };
        // because one scan can be re-scan for any times, to identify each scan, using a uuid, and call it reconId
        // the 'reconId' can also be used as the actual recon id if necessary
        var reconId = Guid.NewGuid();
        _scanControlService.StartScan(scanId, reconId, scanReq);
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