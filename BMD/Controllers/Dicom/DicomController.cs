using BMD.Dicom;
using FellowOakDicom;
using Microsoft.AspNetCore.Mvc;
using SixLabors.ImageSharp.Formats;
using SixLabors.ImageSharp.Formats.Jpeg;

namespace BMD.Controllers.Dicom;

[ApiController]
[Route("api/[controller]")]
public class DicomController(IDicomService dicomService) : ControllerBase
{
    [HttpGet("study/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByStudy([FromRoute] Guid id, CancellationToken cancel)
    {
        var stream = new MemoryStream();
        await dicomService.ExportDicomByStudy(id, stream, cancel);
        stream.Position = 0;
        return File(stream, "application/octet-stream", $"study_dicom_{id}.zip");
    }

    [HttpGet("protocol/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByProtocol([FromRoute] Guid id, CancellationToken cancel)
    {
        var stream = new MemoryStream();
        await dicomService.ExportDicomByProtocol(id, stream, cancel);
        stream.Position = 0;
        return File(stream, "application/octet-stream", $"protocol_dicom_{id}.zip");
    }

    [HttpGet("scan/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByScan([FromRoute] Guid id, CancellationToken cancel)
    {
        var stream = new MemoryStream();
        await dicomService.ExportFullDicomsByScan(id, stream, cancel);
        stream.Position = 0;
        return File(stream, "application/octet-stream", $"scan_dicom_{id}.zip");
    }

    [HttpGet("scan/high/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByScanHigh([FromRoute] Guid id, CancellationToken cancel)
    {
        var stream = new MemoryStream();
        await dicomService.ExportDicomByScan(id, stream, true, cancel);
        stream.Position = 0;
        return File(stream, "application/octet-stream", $"scan-high_dicom_{id}.zip");
    }

    [HttpGet("scan/low/{id}")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(byte[]))]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> GetDicomByScanLow([FromRoute] Guid id, CancellationToken cancel)
    {
        var stream = new MemoryStream();
        await dicomService.ExportDicomByScan(id, stream, false, cancel);
        stream.Position = 0;
        return File(stream, "application/octet-stream", $"scan-low_dicom_{id}.zip");
    }

    [HttpPost("report/pacs/upload/{report_id}")]
    [ProducesResponseType(StatusCodes.Status404NotFound, Type = typeof(void))]
    public async Task<IActionResult> UploadReportToPacs(CancellationToken cancel)
    {
        var body = Request.Body;
/*        using var memo = new MemoryStream();
        body.CopyTo(memo);*/

        var img = await SixLabors.ImageSharp.Image.LoadAsync(Request.Body, cancel);
        
        using var jpegImageStream = new MemoryStream();
        await img.SaveAsync(jpegImageStream, new JpegEncoder(), cancel);

        return Ok();
    }
}

