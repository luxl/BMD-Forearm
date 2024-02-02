using System.Collections.Concurrent;
using System.Net;
using BMD.DeviceControl;
using BMDControlClient;
using DataModel;
using DataModel.Types.Scan;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Scan.Controller;

[ApiController]
[Route("/api/scan")]
public class ScanFlowController(IScanFlow scanControlService, BmdDb db, ScanReqCreator scanReqCreator, FullBodyDeviceControl deviceControl) : ControllerBase
{
    private readonly ConcurrentDictionary<Guid, ScanType> _scanTypes = new();
    
    [HttpPost("{scanId:guid}/auto-position/start")]
    public async Task StartAutoPosition(Guid scanId)
    {
        var scanType = await db.Scan.Scans.Where(s => s.Id == scanId).Select(s => s.ScanType).SingleAsync();
        await scanControlService.AutoPrepareXYPosition(scanId, scanType);
    }

    [HttpPost("{scanId:guid}/start")]
    public async Task<IActionResult> StartScan(Guid scanId, CancellationToken cancellationToken)
    {
        var scan = await db.Scan.Scans.FindAsync(scanId, cancellationToken);
        if (scan is null)
        {
            throw new Exception($"Scan not found for id: {scanId}");
        }
        // clear cache if we start a new scan
        // _scanTypes.Clear();
        // scanReqCreator.Clear();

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

        var status = await deviceControl.GetDeviceStatus(cancellationToken);
        var startPos = new Position(status.Arm.TablePosition, status.Table.TablePosition);
        IList<RowScanPosition> rowScanPositions;
        try
        {
            rowScanPositions = scanReqCreator.GenerateRowScanPositions(startPos, scanId, scanType, scan.ScanLengthMm,
            scan.ScanWidthMm, mode.ScanSpeedMmPerSec, 100);
        }
        catch (Exception e)
        {
            return BadRequest(e.Message);
        }


        var scanReq = new StartScanReq
        {
            ScanId = scanId.ToString(),
            RowScanPositions = { rowScanPositions },
            TubeVoltage = mode.TubeVoltageKv,
            TubeCurrent = mode.TubeCurrentMa,
            ScanLength = scan.ScanLengthMm,
            ScanWidth = scan.ScanWidthMm,
            ScanType = scan.ScanType,
            DetectorSumTime = GetDetectorSumTimeByScanType(scan.ScanType)
        };
        // //test purpose
        // scanReq.TubeVoltage = 70;
        // scanReq.TubeCurrent = 1;

        // because one scan can be re-scan for any times, to identify each scan, using a uuid, and call it reconId
        // the 'reconId' can also be used as the actual recon id if necessary
        var reconId = Guid.NewGuid();

        await db.Scan.ScanRecons.InsertOrUpdateAsync(() => new ScanSchema.ScanRecon
        {
            ScanId = scanId,
            ReconId = reconId
        }, v => new ScanSchema.ScanRecon
        {
            ScanId = scanId,
            ReconId = reconId
        });
        await scanControlService.StartScan(scanId, reconId, scanReq, cancellationToken);
        return Ok();
    }

    int GetDetectorSumTimeByScanType(string scanType)
    {
        return Enum.Parse<ScanType>(scanType) switch
        {
            ScanType.FullBody => 4,
            _ => 2
        };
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

    [HttpPost("{scanId:guid}/start-pos/delta")]
    public async Task UpdateStartPositionByDelta(Guid scanId, PositionDelta delta)
    {
        if (!_scanTypes.ContainsKey(scanId))
        {
            var s = await db.Scan.Scans.Where(v => v.Id == scanId).SingleAsync();
            _scanTypes.TryAdd(scanId, Enum.Parse<ScanType>(s.ScanType));
        }

        var scanType = _scanTypes[scanId];
        scanReqCreator.UpdateStartPositionByDelta(scanType, scanId, delta.DeltaX, delta.DeltaY);
    }

    [HttpDelete("{scanId:guid}/start-pos")]
    public async Task RemoveStartPos(Guid scanId)
    {
        scanReqCreator.RemoveStartPosByScanId(scanId);
    }

    [HttpPost("{scanId:guid}/table/reset")]
    public async Task ResetTable(Guid scanId)
    {
        await scanControlService.ResetTable(scanId);
    }
}