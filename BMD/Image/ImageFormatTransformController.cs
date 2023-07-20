using DataModel;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Image;

[ApiController]
[Route("api/[controller]")]

public class ImageFormatTransformController : ControllerBase
{
    private readonly BmdDb _db;
    private readonly ImageFormatTransformService _imageFormatTransform;
    public ImageFormatTransformController(BmdDb db, ImageFormatTransformService imageFormatTransform) 
    {
        _db = db;
        _imageFormatTransform = imageFormatTransform;
    }

    [HttpGet("scan/{scanId}/high-energy/png")]
    public async Task<IActionResult> TestDb([FromRoute] Guid scanId,CancellationToken cancel)
    {
        var targetResult = await _db.Scan.ScanResults.FindAsync(scanId);
        if (targetResult == null)
        {
            return NotFound("ScanResults Not Exist");
        }

        var targetResultEnergyImgs = targetResult.ResultEnergyImageId;
        if (targetResultEnergyImgs == null)
        {
            return NotFound("ResultEnergyImageId Not Exist");
        }


        using var stream = Request.Body;

        var b = await localStorage.SubTodayDateDirectory().Storage.Blob.Save.SaveAsync(
            new(
                dataStream: stream,
                blob: new(
                    id: Guid.NewGuid(),
                    blobType: DataModel.Types.Blob.BlobType.Unknown,
                    description: null
                )
            ), cancel);

        return Ok(b);
        // await x.InsertToDbAsync(db);

        //return x;
    }
}

