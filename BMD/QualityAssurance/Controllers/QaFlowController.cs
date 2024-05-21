/*using System.Linq.Dynamic.Core;
using BMD.DeviceControl;
using BMD.QualityAssurance.QaType;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

namespace BMD.QualityAssurance.Controllers;

public record SingleTrendData
{
    public required CalibrationResult QaResult { get; init; }
    public required DateTimeOffset QaDate { get; init; }
}

public record TrendData
{
    public required SingleTrendData[] Trend { get; init; }
}

[ApiController]
[Route("/api/QA")]
public class QaFlowController(FullBodyDeviceControl fullBodyDeviceControl, BmdDb db, IQaService qaService, ILogger<QaFlowController> logger): ControllerBase
{
    [HttpPost("{qaId:guid}")]
    public async Task StartQa(Guid qaId)
    {
        await qaService.StartQa(qaId);
    }

    [HttpDelete("{qaId:guid}")]
    public async Task StopQa(Guid qaId)
    {
        await qaService.StopQa(qaId);
    }

    [HttpGet("latest")]
    public async Task<SingleTrendData?> GetLatestQaResult()
    {
        try
        {
            var r = await db.QualityAssurance.Results.OrderByDescending(v => v.EndDate).FirstAsync();
            var rr = JsonConvert.DeserializeObject<CalibrationResult>(r.Result_)!;
            return new SingleTrendData
            {
                QaResult = rr,
                QaDate = r.EndDate
            };
        }
        catch (Exception e)
        {
            logger.LogError("try get latest QA Result failed: {E}", e);
            return null;
        }
    }

    [HttpGet("trends")]
    public async Task<TrendData> GetTrendData()
    {
        var r = await db.QualityAssurance.Results.OrderByDescending(v => v.EndDate).Page(1, 15).ToArrayAsync();
        var t = r.Reverse().Select(v => new SingleTrendData
        {
            QaResult = JsonConvert.DeserializeObject<CalibrationResult>(v.Result_)!,
            QaDate = v.EndDate
        });
        return new TrendData
        {
            Trend = t.ToArray()
        };
    }

    [HttpPost("prepare-table")]
    public async Task PrepareTableForQa(CancellationToken token)
    {
        // reset table if it is not reset-ok
        var tableStatus = await fullBodyDeviceControl.GetDeviceStatus(token);
        if (!tableStatus.Table.IsResetOk || !tableStatus.Arm.IsResetOk)
        {
            await fullBodyDeviceControl.ResetScanTable();
            await fullBodyDeviceControl.ResetScanArm();
        }
        
        // move table to specific position
        var xPos = ConstVars.QaPosX;
        var yPos = ConstVars.QaPosY;
        await fullBodyDeviceControl.MoveScanArmAndWait((float)xPos);
        await fullBodyDeviceControl.MoveScanTableAndWait((float)yPos);
        await fullBodyDeviceControl.SetLaserPower(true);
    }
}*/