using BMD.Scan;
using BMDControlClient;
using DataModel;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TestController
{
    private readonly ScanTable.ScanTableClient _client;
    private readonly ScanControlService _scanControlService;


    private BmdDb db;
    public TestController(BmdDb db, ScanTable.ScanTableClient client, ScanControlService scanControlService)
    {
        this.db = db;
        _client = client;
        _scanControlService = scanControlService;
    }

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

    [HttpPost("test")]
    public async Task<StorageSchema.Blob> TestDb()
    {

        var x = new StorageSchema.Blob
        {
            Id = Guid.Parse("b6c7f406-fd84-46e8-8372-b2fcdee2d2ac"),
            StorageLocation = "abc",
            BlobType = "Test",
            CreatedAt = DateTime.UtcNow,
            Description = "Test",
        };

        // await x.InsertToDbAsync(db);

        return x;
    }
}