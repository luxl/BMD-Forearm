using Microsoft.AspNetCore.Mvc;

namespace BMD.Image;

[ApiController]
[Route("api/[controller]")]

public class ImageFormatTransformController(ImageFormatTransformService imageFormatTransform, ImageQueryService queryService) : ControllerBase
{
    [HttpGet("scan/{scanId}/high-energy/png")]
    public async Task<IActionResult> TransHighEnergyToPng([FromRoute] Guid scanId, CancellationToken cancel)
    {
        var highEnergyImage = await queryService.GetHighEnergyImageByScanId(scanId, cancel);
        var shape = highEnergyImage.ImageMeta.Shape;

        var imgId = await queryService.GetDoubleEnergyImageIdByScanId(scanId, cancel);

        var minmax = await queryService.GetImageMinMax(imgId.Item1, highEnergyImage.ImageData);
       
        var result = await imageFormatTransform.ToPNG(highEnergyImage.ImageData, (float)minmax.Min, (float)minmax.Max, shape.Z, shape.X, cancel);

        return File(result, "image/png");
    }
}

