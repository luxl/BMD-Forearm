using BMD.Image;
using BMD.Recon;
using DataModel;
using MessagePack;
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
    public async Task GetDoubleEnergyImageByScanId(Guid scanId, CancellationToken token)
    {
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);

        await MessagePackSerializer.SerializeAsync(Response.Body, img, MessagePack.Resolvers.ContractlessStandardResolver.Options, token);
    }
}