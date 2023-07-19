using BMD.Image;
using BMD.Recon;
using DataModel;
using Microsoft.AspNetCore.Mvc;
using Storage;

namespace BMD.Scan.Controller;

[ApiController]
[Route("/api/scan-images")]
public class ScanImagesController: ControllerBase
{
    private readonly ImageQueryService _imageQueryService;
    
    public ScanImagesController(ImageQueryService imageQueryService)
    {
        _imageQueryService = imageQueryService;
    }

    [HttpGet("scan-id/{scanId:guid}/double-energy")]
    public async Task<DoubleEnergyImage> GetDoubleEnergyImageByScanId(Guid scanId, CancellationToken token)
    {
        return await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
    }
}