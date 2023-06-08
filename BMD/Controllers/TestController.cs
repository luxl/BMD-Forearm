using BMDControlClient;
using DataModel;
using Microsoft.AspNetCore.Mvc;
using static HQLHttpLibrary.DB;

namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TestController
{
    private readonly ScanTable.ScanTableClient _client;

    public TestController(ScanTable.ScanTableClient client)
    {
        _client = client;
    }

    private DatabaseConnection db;
    public TestController(DatabaseConnection db)
    {
        this.db = db;
    }

    [HttpGet("get-count")]
    public async Task<int> Test()
    {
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

        await x.InsertToDbAsync(db);

        return x;
    }
}