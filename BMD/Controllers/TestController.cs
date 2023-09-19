using BMD.Scan;
using BMDControlClient;
using DataModel;
using DataModel.Types;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Storage;
using HQLCache;
using Microsoft.FSharp.Core;
using System.Text;

namespace BMD.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TestController : ControllerBase
{
/*    private readonly ScanTable.ScanTableClient _client;
    private readonly ScanControlService _scanControlService;*/
    private readonly LocalStorage.LocalStorage localStorage;
    //private readonly LRUCache<string, int> cache;

    private BmdDb db;
    public TestController(BmdDb db,  IConfiguration config)
    {
        this.db = db;
      //  this.cache = cache;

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
/*    [HttpPost("cache/{key}/{val}")]
    public async Task<IActionResult> AddCache([FromRoute] string key, [FromRoute] int val)
    {
        this.cache.Set(key, val);
        return Ok();
    }

    [HttpGet("cache/{key}")]
    public async Task<IActionResult> GetCache([FromRoute] string key)
    {
        return Ok(FSharpOption<int>.get_IsNone( cache.Get(key)) ? null : cache.Get(key).Value);
    }*/


    [HttpPost("saveTest")]
    public async Task<IActionResult> TestSaverStream(CancellationToken cancel)
    {
        var saver = await localStorage.SubTodayDateDirectory().Storage.Blob.Save.SaverStream(
            new(
                id: Guid.NewGuid(),
                blobType: DataModel.Types.Blob.BlobType.Unknown,
                description: null
            ), cancel);

        using var stream = saver.Stream();

        var testString = "ABCDEFG";

        var b = Encoding.ASCII.GetBytes(testString);

        await stream.WriteAsync(b);
        await stream.FlushAsync();
        await stream.WriteAsync(b);
        await stream.FlushAsync();
        await stream.WriteAsync(b);
        stream.Close();

        return Ok(saver.BlobMeta);
        // await x.InsertToDbAsync(db);

        //return x;
    }

    [HttpPost("test")]
    public async Task<IActionResult> TestDb (CancellationToken cancel)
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