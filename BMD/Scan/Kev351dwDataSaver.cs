using System.Buffers.Binary;
using BMDControlClient;
using DataModel;
using DataModel.Types.Blob;
using Parquet;
using Parquet.Data;
using Parquet.Schema;
using SolTechnology.Avro;
using Storage;

namespace BMD.Scan;

public record PixelData
{
    public ushort[] Bins = new ushort[5];
}

public record FrameData
{
    public readonly PixelData[] Pixels = new PixelData[64];
    public ushort Status;
    public ushort CheckSum;
}

// data handler for keV_351DW detector
public class Kev351dwDataSaver: IRawDataSaver
{
    private readonly IConfiguration _config;
    private readonly IServiceProvider _serviceProvider;
    
    private readonly DataField<ushort> _statusField = new DataField<ushort>("status");
    private readonly DataField<ushort> _checksumField = new DataField<ushort>("checksum");
    private readonly DataField<ushort>[] _binFields = { new("bin0"), new("bin1"), new("bin2"),new("bin3"), new("bin4") };

    public ParquetSchema Schema { get; }

    public Kev351dwDataSaver(IConfiguration config, IServiceProvider serviceProvider)
    {
        _config = config;
        _serviceProvider = serviceProvider;
        Schema = new ParquetSchema(
                      _statusField,
                        _checksumField
                      ,
            new ListField("pixels", new StructField(ListField.ElementName,
                _binFields[0],
                _binFields[1],
                _binFields[2],
                _binFields[3],
                _binFields[4]
            ))
  
        );
    }
    
    private FrameData RawImageData2FrameData(RawImageData raw)
    {
        var data = raw.Data.Span;
        if (data.Length != 1284)
        {
            throw new Exception($"frame size must equal 1280, got {data.Length}");
        }

        var frame = new FrameData();
        for (int i = 0; i < frame.Pixels.Length; i++)
        {
            var start = i * 10;
            frame.Pixels[i] = new PixelData
            {
             Bins   = new []
             {
                 BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start, 2)),
                 BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 2, 2)),
                 BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 4, 2)),
                 BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 6, 2)),
                 BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 8, 2))
             }
            };
        }

        frame.Status = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(1276, 2));
        frame.CheckSum = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(1278, 2));

        return frame;
    }

    public async Task SaveWholeRawData(Guid blobId, IEnumerable<IEnumerable<RawImageData>> allData)
    {
        Console.WriteLine("saving raw data");
        using var scope = _serviceProvider.CreateScope();
        await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        
        var storePath = _config
            .GetSection("Storage")
            .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
        var storeDir = new DirectoryInfo(storePath);
        var store = new LocalStorage.LocalStorage(new IStorage.StorageManagerEnvironment(db, storeDir)); 
        var saver = await store.SubTodayDateDirectory().SubDirectory("blob").Storage.Blob.Save.SaverStream(
                new (blobId, BlobType.Unknown, "raw-data"), new CancellationToken());

        await using var stream = saver.Stream();
        using var writer = await ParquetWriter.CreateAsync(Schema, stream);

        foreach (var data in allData)
        {
            await _saveOneRowUsingParquet(data, writer);
        }
    }

    public async Task SaveOneRowRawData(IEnumerable<RawImageData> oneRowData, ParquetWriter writer)
    {
        await _saveOneRowUsingParquet(oneRowData, writer);
    }

    private static async Task _saveRawDataUsingAvro(IEnumerable<IEnumerable<RawImageData>> rawData)
    {

    }

    private async Task _saveOneRowUsingParquet(IEnumerable<RawImageData> oneRowData, ParquetWriter writer)
    {
        using var rgw = writer.CreateRowGroup(); // rowGroupWriter need to be disposed when row-group is done
        var frames = oneRowData.Select(RawImageData2FrameData).ToArray();
        
        // repeat-level, one frame has 64 pixels, so it should be 0 at the times of 64.
        var r = frames.SelectMany(f => f.Pixels.Select(p => 1)).ToArray();
        for (int i = 0; i < frames.Length; i++)
        {
            r[64 * i] = 0;
        }
        
        await rgw.WriteColumnAsync(new DataColumn(
            _statusField,
            frames.Select(f => f.Status).ToArray()
        ));
        
        await rgw.WriteColumnAsync(new DataColumn(
            _checksumField,
            frames.Select(f => f.CheckSum).ToArray()
        ));
        
        for (int i = 0; i < 5; i++)
        {
            var ii = i;
            await rgw.WriteColumnAsync(new DataColumn(
                _binFields[ii],
                frames.SelectMany(f => f.Pixels.Select(p => p.Bins[ii])).ToArray(),
                r
            ));
        }
    }
}