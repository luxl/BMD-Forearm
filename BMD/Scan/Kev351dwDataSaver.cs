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
    public ulong Time;
    public double YPos;
    public double XPos;
    public double XSpeed;
    public ulong XPosTime;
    public ushort BinEnabled;
    public PixelData[] Pixels = new PixelData[128];
    public ushort Status;
    public ushort CheckSum;
}

// data handler for keV_351DW detector
public class Kev351dwDataSaver: IRawDataSaver
{
    private readonly IConfiguration _config;
    private readonly IServiceProvider _serviceProvider;
    
    private readonly DataField<ulong> _timeField = new ("time");
    private readonly DataField<double> _yPosField = new ("yPos");
    private readonly DataField<double> _xPosField = new ("xPos");
    private readonly DataField<double> _xSpeedField = new ("xSpeed");
    private readonly DataField<ulong> _xPosTimeField = new ("xPosTime");
    private readonly DataField<ushort> _binEnableField = new ("binEnabled");

    private readonly DataField<ushort> _statusField = new DataField<ushort>("status");
    private readonly DataField<ushort> _checksumField = new DataField<ushort>("checksum");
    private readonly DataField<ushort>[] _binFields = { new("bin0"), new("bin1"), new("bin2"),new("bin3"), new("bin4") };

    public ParquetSchema Schema { get; }

    public Kev351dwDataSaver(IConfiguration config, IServiceProvider serviceProvider)
    {
        _config = config;
        _serviceProvider = serviceProvider;
        Schema = new ParquetSchema(
            _timeField, _yPosField, _xPosField, _xSpeedField, _xPosTimeField, _binEnableField,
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
        // if (data.Length != 1284)
        // {
        //     throw new Exception($"frame size must equal 1280, got {data.Length}");
        // }

        var frame = new FrameData
        {
            Time = BinaryPrimitives.ReadUInt64LittleEndian(data.Slice(0, 8)),
            YPos = BinaryPrimitives.ReadInt32LittleEndian(data.Slice(8, 4)) * 0.01,
            XPos = BinaryPrimitives.ReadInt32LittleEndian(data.Slice(12, 4)) * 0.01,
            XSpeed = BinaryPrimitives.ReadInt32LittleEndian(data.Slice(16, 4)) * 0.01,
            XPosTime = BinaryPrimitives.ReadUInt64LittleEndian(data.Slice(20, 8)),
            BinEnabled = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(28, 2)),
        };

        var binCount = FindSetBitNumber(frame.BinEnabled);

        for (int i = 0; i < frame.Pixels.Length; i++)
        {
            var start = i * (binCount * 2) + 32;
            frame.Pixels[i] = new PixelData
            {
                Bins = new ushort[5]
                {
                    0,0,0,0,0
                }
            };
            if ((frame.BinEnabled & 0x01) == 0x01)
            {
                frame.Pixels[i].Bins[0] = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(start, 2));
                // Console.WriteLine($"start: {start}, bin0:{frame.Pixels[i].Bins[0]}");
                start += 2;
            }
            if ((frame.BinEnabled & 0x02) == 0x02)
            {
                frame.Pixels[i].Bins[1] = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(start, 2));
                // Console.WriteLine($"start: {start}, bin0:{frame.Pixels[i].Bins[1]}");
                start += 2;
            }
            if ((frame.BinEnabled & 0x04) == 0x04)
            {
                frame.Pixels[i].Bins[2] = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(start, 2));
                // Console.WriteLine($"start: {start}, bin0:{frame.Pixels[i].Bins[2]}");
                start += 2;
            }
            if ((frame.BinEnabled & 0x08) == 0x08)
            {
                frame.Pixels[i].Bins[3] = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(start, 2));
                // Console.WriteLine($"start: {start}, bin0:{frame.Pixels[i].Bins[3]}");
                start += 2;
            }
            if ((frame.BinEnabled & 0x10) == 0x10)
            {
                frame.Pixels[i].Bins[4] = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(start, 2));
                // Console.WriteLine($"start: {start}, bin0:{frame.Pixels[i].Bins[4]}");
            }
            
            
            // frame.Pixels[i] = new PixelData
            // {
            //     Bins   = new []
            //     {
            //         BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start, 2)),
            //         BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 2, 2)),
            //         BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 4, 2)),
            //         BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 6, 2)),
            //         BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 8, 2))
            //     }
            // };
        }

        frame.Status = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(data.Length - 4, 2));
        frame.CheckSum = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(data.Length - 2, 2));

        return frame;
    }

    private static int FindSetBitNumber(int v)
    {
        v = v - ((v >> 1) & 0x55555555);
        v = (v & 0x33333333) + ((v >> 2) & 0x33333333);
        return ((v + (v >> 4) & 0xF0F0F0F) * 0x1010101) >> 24;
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
        
        // repeat-level, one frame has 128 pixels, so it should be 0 at the times of 128.
        var r = frames.SelectMany(f => f.Pixels.Select(p => 1)).ToArray();
        for (int i = 0; i < frames.Length; i++)
        {
            r[128 * i] = 0;
        }
        await rgw.WriteColumnAsync(new DataColumn(
            _timeField,
            frames.Select(f => f.Time).ToArray()
        ));
        await rgw.WriteColumnAsync(new DataColumn(
            _yPosField,
            frames.Select(f => f.YPos).ToArray()
        ));
        await rgw.WriteColumnAsync(new DataColumn(
            _xPosField,
            frames.Select(f => f.XPos).ToArray()
        ));
        await rgw.WriteColumnAsync(new DataColumn(
            _xSpeedField,
            frames.Select(f => f.XSpeed).ToArray()
        ));
        await rgw.WriteColumnAsync(new DataColumn(
            _xPosTimeField,
            frames.Select(f => f.XPosTime).ToArray()
        ));
        await rgw.WriteColumnAsync(new DataColumn(
            _binEnableField,
            frames.Select(f => f.BinEnabled).ToArray()
        ));
        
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