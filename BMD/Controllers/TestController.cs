using BMDControlClient;
using Microsoft.AspNetCore.Mvc;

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

    [HttpGet("get-count")]
    public async Task<int> Test()
    {
        return 0;
    }

    [HttpPost("move-table-test")]
    public async Task ScanTableMoveTest()
    {
        var r = await _client.MoveScanTableAsync(new MoveScanTableReq{Position = 8});
        Console.WriteLine(r.Code);
    }
}