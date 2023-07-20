using DataModel;
using FSharpPlus;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Formatters;
using Storage;
using System.Net.Mime;

namespace BMD.Image;

[ApiController]
[Route("api/[controller]")]

public class ImageFormatTransformController : ControllerBase
{
    private readonly BmdDb _db;
    private LocalStorage.LocalStorage _storage;
    private readonly ImageFormatTransformService _imageFormatTransform;
    public ImageFormatTransformController(BmdDb db, ImageFormatTransformService imageFormatTransform, IConfiguration config) 
    {
        _db = db;
        _imageFormatTransform = imageFormatTransform;
        var storePath = config
            .GetSection("Storage")
            .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
        var storeDir = new DirectoryInfo(storePath);

        _storage = new LocalStorage.LocalStorage(
            new(
                dB: db,
                storageDirectory: storeDir
            ));
    }

    [HttpGet("scan/{scanId}/high-energy/png")]
    public async Task<IActionResult> TestDb([FromRoute] Guid scanId,CancellationToken cancel)
    {
        var targetResult = await _db.Scan.ScanResults.FindAsync(scanId, cancel);
        if (targetResult == null)
        {
            return NotFound("ScanResults Not Exist");
        }

        var targetResultEnergyImageId = targetResult.ResultEnergyImageId;
        if (targetResultEnergyImageId == null)
        {
            return NotFound("ResultEnergyImageId Not Exist");
        }

        var targetResultEnergyImage = await _db.Scan.ResultEnergyImages.FindAsync((Guid)targetResultEnergyImageId, cancel);
        if (targetResultEnergyImage == null)
        {
            return NotFound("ResultEnergyImage Not Exist");
        }

        var targetHighEnergyImage = targetResultEnergyImage.HighEnergyImageId;

        var shape = (await _db.Image.ImageShapes.FindAsync(targetHighEnergyImage, cancel)) ?? throw new Exception($"img with {targetHighEnergyImage} has no shape");

        using var imgStream = await _storage.Storage.Image.Find.FindImageDataByIdAsync(targetHighEnergyImage, cancel);

        Console.WriteLine("imgstream", imgStream.Position, imgStream.Length);
        
        using var reader = new BinaryReader(imgStream);

        if(shape.X == 0 || shape.Y == 0 || shape.Z == 0)
        {
            throw new Exception("image shape has value 0");
        }

        var rawData = new short[shape.X * shape.Y * shape.Z];

        for(int i = 0; i < rawData.Length; ++i)
        {
            var val  = reader.ReadInt16();

          //  Console.WriteLine("readraw ", val);

            rawData[i] = val;
        }

        var result = _imageFormatTransform.ToPNG(rawData, 0, 300, shape.Z, shape.X, cancel);

        return File(result, "image/png");
        // await x.InsertToDbAsync(db);

        //return x;
    }
}

