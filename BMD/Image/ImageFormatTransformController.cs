using Microsoft.AspNetCore.Mvc;

namespace BMD.Image;

[ApiController]
[Route("api/[controller]")]

public class ImageFormatTransformController(
    ImageFormatTransformService imageFormatTransform,
    ImageQueryService queryService,
    IConfiguration configuration)
    : ControllerBase
{
    [HttpGet("scan/{scanId}/high-energy/png")]
    public async Task<IActionResult> TransHighEnergyToPng([FromRoute] Guid scanId, CancellationToken cancel)
    {
        var highEnergyImage = await queryService.GetHighEnergyImageByScanId(scanId, Utils.IsShowHighImg(configuration), cancel);
        var shape = highEnergyImage.ImageMeta.Shape;

        var imgId = await queryService.GetDoubleEnergyImageIdByScanId(scanId, Utils.IsShowHighImg(configuration),cancel);

        var minmax = await queryService.GetImageMinMax(imgId.Item1, highEnergyImage.ImageData);
       

        var result = await imageFormatTransform.ToPNG(highEnergyImage.ImageData, (float)minmax.Min, (float)minmax.Max, shape.Z, shape.X, cancel);

        return File(result, "image/png");
    }
    
    [HttpGet("scan/{scanId}/low-energy/png")]
    public async Task<IActionResult> TransLowEnergyToPng([FromRoute] Guid scanId, CancellationToken cancel)
    {
        var images = await queryService.GetDoubleEnergyImageByScanId(scanId, Utils.IsShowHighImg(configuration), cancel);
        var lowEnergyImage = Utils.IsShowHighImg(configuration) ? images.LowImg ?? images.CompositionImage : images.CompositionImage;
        var shape = lowEnergyImage.ImageMeta.Shape;
        
        var minmax = await queryService.GetImageMinMax(lowEnergyImage.ImageMeta.Image.Id, lowEnergyImage.ImageData);

        var result = await imageFormatTransform.ToPNG(lowEnergyImage.ImageData, (float)minmax.Min, (float)minmax.Max, shape.Z, shape.X, cancel);

        return File(result, "image/png");
    }
}

