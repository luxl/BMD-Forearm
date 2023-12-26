using BMDControlClient;
using DataModel;
using DataModel.Types.Scan;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Scan.Controller;

[ApiController]
[Route("/api/scan")]
public class ScanFlowController(IScanFlow scanControlService, BmdDb db) : ControllerBase
{
    [HttpPost("{scanId:guid}/start")]
    public async Task StartScan(Guid scanId, CancellationToken cancellationToken)
    {
        var scan = await db.Scan.Scans.FindAsync(scanId, cancellationToken);
        if (scan is null)
        {
            throw new Exception($"Scan not found for id: {scanId}");
        }

        ScanSchema.ScanMode mode;
        try
        {
            mode = await scan.Modes(db).Where(s => s.Id == scan.FinalScanModeId).SingleAsync(cancellationToken);
        }
        catch (Exception e)
        {
            throw new Exception("Failed to get scan mode, not exit", e);
        }

        var scanType = Enum.Parse<DataModel.Types.Scan.ScanType>(scan.ScanType);
        var (speed, gap) = GetSpeedAndGapByScanId(scanId, scanType);
        var scanReq = new StartScanReq
        {
            ScanId = scanId.ToString(),
            ScanWidth = scan.ScanWidthMm,
            ScanLength = scan.ScanLengthMm,
            TubeVoltage = mode.TubeVoltageKv,
            TubeCurrent = mode.TubeCurrentMa,
            Speed = speed,
            RowGap = gap,
        };
        //test purpose
        scanReq.TubeVoltage = 70;
        scanReq.TubeCurrent = 1;

        // because one scan can be re-scan for any times, to identify each scan, using a uuid, and call it reconId
        // the 'reconId' can also be used as the actual recon id if necessary
        var reconId = Guid.NewGuid();
        await scanControlService.StartScan(scanId, reconId, scanReq, cancellationToken);
    }

    (float, float) GetSpeedAndGapByScanId(Guid scanId, DataModel.Types.Scan.ScanType scanType)
    {
        var query = from scan in db.Scan.Scans
            join scanMode in db.Scan.ScanModes on scan.FinalScanModeId equals scanMode.Id
            where scan.Id == scanId
            select scanMode;
        
        var normalSpeed = 50;
        var fasterSpeed = 100;
        return scanType switch
        {
            ScanType.AtypicalFemurFracture => (normalSpeed, 0),
            ScanType.LeftForearm => (normalSpeed, 0),
            ScanType.RightForearm => (normalSpeed, 0),
            ScanType.FullBody => (normalSpeed, 0),
            ScanType.LeftHand => (normalSpeed, 0),
            ScanType.RightHand => (normalSpeed, 0),
            ScanType.Kid => (normalSpeed, 0),
            ScanType.LateralSpine => (normalSpeed, 0),
            ScanType.LeftFemur => (normalSpeed, 0),
            ScanType.RightFemur => (normalSpeed, 0),
            ScanType.LeftOrthopedicHip => (normalSpeed, 0),
            ScanType.RightOrthopedicHip => (normalSpeed, 0),
            ScanType.LeftOrthopedicKnee => (normalSpeed, 0),
            ScanType.RightOrthopedicKnee => (normalSpeed, 0),
            ScanType.OrthostaticSpine => (normalSpeed, 0),
            ScanType.SmallAnimal => (normalSpeed, 0),
           // _ => throw new ArgumentOutOfRangeException(nameof(scanType), scanType, null)
        };
    }

    [HttpPost("{scanId:guid}/pause")]
    public async Task PauseScan(Guid scanId)
    {
        await scanControlService.PauseCurrentScan(scanId);
    }

    [HttpPost("{scanId:guid}/resume")]
    public async Task ResumeScan(Guid scanId)
    {
        await scanControlService.ResumeCurrentScan(scanId);
    }

    [HttpPost("{scanId:guid}/stop")]
    public async Task StopScan(Guid scanId)
    {
        await scanControlService.StopCurrentScan(scanId);
    }
}