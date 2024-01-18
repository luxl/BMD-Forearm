using System.Linq.Dynamic.Core;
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
public class QaFlowController: ControllerBase
{
    private readonly ILogger<QaFlowController> _logger;
    private readonly BmdDb _db;
    private readonly IQaService _qaService;

    public QaFlowController(ILogger<QaFlowController> logger, BmdDb db, IQaService qaService)
    {
        _logger = logger;
        _db = db;
        _qaService = qaService;
    }

    [HttpPost("{qaId:guid}")]
    public async Task StartQa(Guid qaId)
    {
        await _qaService.StartQa(qaId);
    }

    [HttpDelete("{qaId:guid}")]
    public async Task StopQa(Guid qaId)
    {
        await _qaService.StopQa(qaId);
    }

    [HttpGet("latest")]
    public async Task<CalibrationResult> GetLatestQaResult()
    {
        try
        {
            var r = await _db.QualityAssurance.Results.OrderByDescending(v => v.EndDate).FirstAsync();
            return JsonConvert.DeserializeObject<CalibrationResult>(r.Result_)!;
        }
        catch (Exception e)
        {
            _logger.LogError("try get latest QA Result failed: {}", e);
            throw;
        }
    }

    [HttpGet("trends")]
    public async Task<TrendData> GetTrendData()
    {
        var r = await _db.QualityAssurance.Results.OrderByDescending(v => v.EndDate).Page(0, 90).ToArrayAsync();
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
}