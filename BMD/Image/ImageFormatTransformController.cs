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

        var imgId = await _queryService.GetDoubleEnergyImageIdByScanId(scanId, cancel);

        var minmax = await _queryService.GetImageMinMax(imgId.Item1, highEnergyImage.ImageData);
       

        var result = await _imageFormatTransform.ToPNG(highEnergyImage.ImageData, (float)minmax.Min, (float)minmax.Max, shape.Z, shape.X, cancel);

        return File(result, "image/png");
    }
}

