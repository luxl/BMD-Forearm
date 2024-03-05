using Microsoft.AspNetCore.Mvc;

namespace BMD.Image;

[ApiController]
[Route("api/[controller]")]

public class ImageFormatTransformController(ImageFormatTransformService imageFormatTransform, ImageQueryService queryService) : ControllerBase
{
    // 前臂用的 LowAvg 图，跟全身不一样
    [HttpGet("scan/{scanId}/high-energy/png")]
    public async Task<IActionResult> TransHighEnergyToPng([FromRoute] Guid scanId, CancellationToken cancel)
    {
        var lowAvgImg = await queryService.GetLowAvgEnergyImageByScanId(scanId, cancel);
        var shape = lowAvgImg.ImageMeta.Shape;
        
        
        var result = await imageFormatTransform.ToPNG(lowAvgImg.ImageData, (float)lowAvgImg.ImageMinMax.Min, (float)lowAvgImg.ImageMinMax.Max, shape.Z, shape.X, cancel);

        return File(result, "image/png");
    }
}

