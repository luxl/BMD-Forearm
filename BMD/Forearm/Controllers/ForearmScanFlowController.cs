using BMD.Forearm.Scan;
using DataModel;
using DataModel.Types.Scan;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Scan.Controller;

[ApiController]
[Route("/api/scan")]
public class ForearmScanFlowController(ScanService scanService, BmdDb db) : ControllerBase
{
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

        //var status = await deviceControl.GetDeviceStatus(cancellationToken);
        //var startPos = new Position(status.Arm.TablePosition, status.Table.TablePosition);
        /*        IList<RowScanPosition> rowScanPositions;
                try
                {
                    rowScanPositions = scanReqCreator.GenerateRowScanPositions(startPos, scanId, scanType, scan.ScanLengthMm,
                    scan.ScanWidthMm, mode.ScanSpeedMmPerSec, 100);
                }
                catch (Exception e)
                {
                    return BadRequest(e.Message);
                }*/

        /*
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
        */

        var param = new DetectorInit
        {
            //SnapLowTimeMs = TimeSpan.FromMilliseconds(2250),
            //SnapHighTimeMs = TimeSpan.FromMilliseconds(82500),
            TubePayload = new TubePayload
            {
                EnergyLowKV = 55,
                EnergyHighKV = 85,
                EnergyLowExplosureTime = TimeSpan.FromMilliseconds(3000),
                EnergyHighExplosureTime = TimeSpan.FromMilliseconds(3000),
                EnergyLowElectricCurrentMA = 0.35,
                EnergyHighElectricCurrentMA = 0.45
            }
        };

        // //test purpose
        // scanReq.TubeVoltage = 70;
        // scanReq.TubeCurrent = 1;

        // because one scan can be re-scan for any times, to identify each scan, using a uuid, and call it reconId
        // the 'reconId' can also be used as the actual recon id if necessary
        var reconId = Guid.NewGuid();
        await scanService.StartScan(scanId, reconId, param, cancellationToken);
        return Ok();
    }

    int GetDetectorSumTimeByScanType(string scanType)
    {
        return Enum.Parse<ScanType>(scanType) switch
        {
            _ => 4
        };
    }

    [HttpPost("{scanId:guid}/stop")]
    public async Task StopScan(Guid scanId)
    {
        await scanService.StopCurrentScan(scanId);
    }
}