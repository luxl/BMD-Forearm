using DataModel;
using Microsoft.AspNetCore.Mvc;

namespace BMD.QualityAssurance.Controllers;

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
}