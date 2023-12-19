using Microsoft.AspNetCore.Mvc;

namespace BMD.Image;

[ApiController]
[Route("api/[controller]")]

public class ImageFormatTransformController : ControllerBase
{
    private readonly ImageFormatTransformService _imageFormatTransform;
    private readonly ImageQueryService _queryService;
    public ImageFormatTransformController(ImageFormatTransformService imageFormatTransform, ImageQueryService queryService)
    {
        _imageFormatTransform = imageFormatTransform;
        _queryService = queryService;
    }

    [HttpGet("scan/{scanId}/high-energy/png")]
    public async Task<IActionResult> TransHighEnergyToPng([FromRoute] Guid scanId, CancellationToken cancel)
    {
        var highEnergyImage = await _queryService.GetHighEnergyImageByScanId(scanId, cancel);
        var shape = highEnergyImage.ImageMeta.Shape;

        var result = await _imageFormatTransform.ToPNG(highEnergyImage.ImageData, 0, 300, shape.Z, shape.X, cancel);

        return File(result, "image/png");
    }
}

