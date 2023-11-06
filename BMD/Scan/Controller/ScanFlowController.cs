using BMDControlClient;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Scan.Controller;

[ApiController]
[Route("/api/scan")]
public class ScanFlowController: ControllerBase
{
    private readonly IScanFlow _scanControlService;
    private readonly BmdDb _db;

    public ScanFlowController(IScanFlow scanControlService, BmdDb db)
    {
        _scanControlService = scanControlService;
        _db = db;
    }

    [HttpPost("{scanId:guid}/start")]
    public async Task StartScan(Guid scanId, CancellationToken cancellationToken)
    {
        var scan = await _db.Scan.Scans.FindAsync(scanId, cancellationToken);
        if (scan is null)
        {
            throw new Exception($"Scan not found for id: {scanId}");
        }

        ScanSchema.ScanMode mode;
        try
        {
            mode = await scan.Modes(_db).Where(s => s.Id == scan.FinalScanModeId).SingleAsync(cancellationToken);
        }
        catch (Exception e)
        {
            throw new Exception("Failed to get scan mode, not exit", e);
        }

        var (speed, gap) = GetScanSpeedAndGapByScanType(scan.ScanType);
        var scanReq = new StartScanReq
        {
            ScanId = scanId.ToString(),
            ScanWidth = (float)scan.ScanWidthMm,
            ScanLength = (float)scan.ScanLengthMm,
            TubeVoltage = (float)mode.TubeVoltageKv,
            TubeCurrent = (float)mode.TubeCurrentMa,
            Speed = speed,
            RowGap = gap,
        };
        //test purpose
        scanReq.TubeVoltage = 70;
        scanReq.TubeCurrent = 1;
        
        // because one scan can be re-scan for any times, to identify each scan, using a uuid, and call it reconId
        // the 'reconId' can also be used as the actual recon id if necessary
        var reconId = Guid.NewGuid();
        await _scanControlService.StartScan(scanId, reconId, scanReq, cancellationToken);
    }

    (float, float) GetScanSpeedAndGapByScanType(string scanType)
    {
        return scanType switch
        {
            "AtypicalFemurFracture" => (100, 0),
            "Forearm" => (100, 0),
            "FullBody" => (100, 0),
            "Hand" => (100, 0),
            "Kid" => (100, 0),
            "LateralSpine" => (100, 0),
            "LeftFemur" => (100, 0),
            "OrthopedicHip" => (100, 0),
            "OrthopedicKnee" => (100, 0),
            "OrthostaticSpine" => (100, 0),
            "RightFemur" => (100, 0),
            "SmallAnimal" => (100, 0),
            _ => throw new ArgumentOutOfRangeException(nameof(scanType), scanType, null)
        };
    }

    [HttpPost("{scanId:guid}/pause")]
    public async Task PauseScan(Guid scanId)
    {
        await _scanControlService.PauseCurrentScan(scanId);
    }

    [HttpPost("{scanId:guid}/resume")]
    public async Task ResumeScan(Guid scanId)
    {
        await _scanControlService.ResumeCurrentScan(scanId);
    }

    [HttpPost("{scanId:guid}/stop")]
    public async Task StopScan(Guid scanId)
    {
        await _scanControlService.StopCurrentScan(scanId);
    }
}