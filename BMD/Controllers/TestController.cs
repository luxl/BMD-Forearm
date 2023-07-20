using BMD.Scan;
using BMDControlClient;
using DataModel;
using DataModel.Types;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Storage;

namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TestController : ControllerBase
{
/*    private readonly ScanTable.ScanTableClient _client;
    private readonly ScanControlService _scanControlService;*/
    private readonly LocalStorage.LocalStorage localStorage;

    private BmdDb db;
    public TestController(BmdDb db, /*ScanTable.ScanTableClient client, ScanControlService scanControlService,*/ IConfiguration config)
    {
        this.db = db;
/*        _client = client;
        _scanControlService = scanControlService;*/
        var storePath = config
            .GetSection("Storage")
            .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
        var storeDir = new DirectoryInfo(storePath);

        localStorage = new LocalStorage.LocalStorage(
        new(
            dB: db,
            storageDirectory: storeDir
        ));

    }
/*
    [HttpGet("get-count")]
    [AllowAnonymous]
    public async Task<int> Test()
    {
        await _scanControlService.Mock();
        return 0;
    }

    [HttpPost("move-table-test")]
    public async Task ScanTableMoveTest()
    {
        var r = await _client.MoveScanTableAsync(new MoveScanTableReq { Position = 8 });
        Console.WriteLine(r.Code);
    }
*/
    [HttpPost("test")]
    public async Task<IActionResult> TestDb(CancellationToken cancel)
    {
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