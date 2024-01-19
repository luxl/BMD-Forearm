using System.Linq.Dynamic.Core;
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
            logger.LogError("try get latest QA Result failed: {}", e);
            return null;
        }
    }

    [HttpGet("trends")]
    public async Task<TrendData> GetTrendData()
    {
        var r = await db.QualityAssurance.Results.OrderByDescending(v => v.EndDate).Page(0, 90).ToArrayAsync();
        var t = r.Select(v => new SingleTrendData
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
    public async Task PrepareTableForQa()
    {
        // move table to specific position
        const float xPos = 246 - 25;
        const float yPos = 706 + 60;
        await fullBodyDeviceControl.MoveScanArmAndWait(xPos);
        await fullBodyDeviceControl.MoveScanTableAndWait(yPos);
    }
}