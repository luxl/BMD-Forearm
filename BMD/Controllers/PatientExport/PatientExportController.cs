using DataModel;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Controllers.PatientExport;

public record PatientExportRequest
{
    public required DateTimeOffset StartDate { get; init; }
    public required DateTimeOffset EndDate { get; init; }
}

[ApiController]
[Route("/api/patient-export")]
public class PatientExportController(BmdDb db): ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> ExportPatientInfoExcel([FromBody] PatientExportRequest exportRequest, CancellationToken token)
    {
        return Ok();
    }
}