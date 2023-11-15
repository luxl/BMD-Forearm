using BMD.Controllers.Tool;
using BMD.Dicom;
using Database.Tools;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using Microsoft.FSharp.Data.UnitSystems.SI.UnitNames;
using System.Linq.Dynamic.Core;
using System.Text;
using System.Threading;

namespace BMD.Controllers.Dicom;

[ApiController]
[Route("api/[controller]")]
public class DicomController : ControllerBase
{

    private readonly IDicomService _dicomService;
    public DicomController(IDicomService dicomService)
    {
        _dicomService = dicomService;
    }

    [HttpGet("study/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByStudy([FromRoute] Guid id, CancellationToken cancel)
    {
        Response.ContentType = "application/octet-stream";
        Response.Headers.Append("Content-Disposition", $"attachment; filename=\"study_dicom_{id}.zip\"");
        await _dicomService.ExportDicomByStudy(id, Response.BodyWriter.AsStream(), cancel);
        return Ok();
    }
    [HttpGet("protocol/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByProtocol([FromRoute] Guid id, CancellationToken cancel)
    {
        Response.ContentType = "application/octet-stream";
        Response.Headers.Append("Content-Disposition", $"attachment; filename=\"protocol_dicom_{id}.zip\"");
        await _dicomService.ExportDicomByProtocol(id, Response.BodyWriter.AsStream(), cancel);
        return Ok();
    }
    [HttpGet("scan/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByScan([FromRoute] Guid id, CancellationToken cancel)
    {
        Response.ContentType = "application/octet-stream";
        Response.Headers.Append("Content-Disposition", $"attachment; filename=\"scan_dicom_{id}.zip\"");
        await _dicomService.ExportFullDicomsByScan(id, Response.BodyWriter.AsStream(), cancel);
        return Ok();
    }
    [HttpGet("scan/high/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByScanHigh([FromRoute] Guid id, CancellationToken cancel)
    {
        Response.ContentType = "application/octet-stream";
        Response.Headers.Append("Content-Disposition", $"attachment; filename=\"scan_high-result_dicom_{id}.zip\"");
        await _dicomService.ExportDicomByScan(id, Response.BodyWriter.AsStream(), true, cancel);
        return Ok();
    }

    [HttpGet("scan/low/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByScanLow([FromRoute] Guid id, CancellationToken cancel)
    {
        Response.ContentType = "application/octet-stream";
        Response.Headers.Append("Content-Disposition", $"attachment; filename=\"scan_low-result_dicom_{id}.zip\"");
        await _dicomService.ExportDicomByScan(id, Response.BodyWriter.AsStream(), false, cancel);
        return Ok();
    }

}

