using BMDControlClient;
using DataModel;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TestController
{
    private readonly ScanTable.ScanTableClient _client;


    private BmdDb db;
    public TestController(BmdDb db, ScanTable.ScanTableClient client)
    {
        this.db = db;
        _client = client;
    }


    [HttpPost("move-table-test")]
    public async Task ScanTableMoveTest()
    {
        var r = await _client.MoveScanTableAsync(new MoveScanTableReq { Position = 8 });
        Console.WriteLine(r.Code);
    }

    [HttpPost("test")]
    public StorageSchema.Blob TestDb()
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