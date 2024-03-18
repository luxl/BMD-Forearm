using BMD.Image;
using MessagePack;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Primitives;

namespace BMD.Scan.Controller;

[ApiController]
[Route("/api/scan-images")]
public class ScanImagesController(ImageQueryService imageQueryService, IConfiguration config) : ControllerBase
{
    [HttpGet("scan-id/{scanId:guid}/double-energy")]
    public async Task GetDoubleEnergyImageByScanId(Guid scanId, CancellationToken token)
    {
        Response.Headers.Add(new KeyValuePair<string, StringValues>("content-type", "application/octet-stream"));
        // 根据配置决定：在前端页面显示高低能图还是骨密度图
        var useHighImg = BMD.Utils.IsShowHighImg(config);
        var img = await imageQueryService.GetDoubleEnergyImageByScanId(scanId, useHighImg, token);
        await MessagePackSerializer.SerializeAsync(Response.Body, img, MessagePack.Resolvers.ContractlessStandardResolver.Options, token);
    }
    
    [HttpGet("scan-id/{scanId:guid}/full-body-extra-png-image")]
    public async Task GetFullBodyExtraPngImageByScanId(Guid scanId, CancellationToken token)
    {
        var img = await imageQueryService.GetFullBodyExtraPngImageByScanId(scanId, token);
        await MessagePackSerializer.SerializeAsync(Response.Body, img, MessagePack.Resolvers.ContractlessStandardResolver.Options, token);
    }
}