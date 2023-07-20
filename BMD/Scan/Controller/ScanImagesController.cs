using BMD.Image;
using MessagePack;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Primitives;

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
        Response.Headers.Add(new KeyValuePair<string, StringValues>("content-type", "application/octet-stream"));
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        // var s = new MemoryStream(10000);
        await MessagePackSerializer.SerializeAsync(Response.Body, img, MessagePack.Resolvers.ContractlessStandardResolver.Options, token);
        // if (s.CanSeek)
        // {
        //     s.Seek(0, SeekOrigin.Begin);
        // }
        // return new FileStreamResult(s, "application/octet-stream");
    }
}