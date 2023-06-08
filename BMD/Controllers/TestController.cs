using DataModel;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using static HQLHttpLibrary.DB;

namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TestController
{
    private DatabaseConnection db;
    public TestController(DatabaseConnection db) {
        this.db = db;
    }

    [HttpGet("get-count")]
    public async Task<int> Test()
    {
        return 0;
    }

    [HttpPost("test")]
    public async Task<IResult> TestDb()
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

        return Results.Ok();
    }
}