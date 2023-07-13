using System.Buffers.Binary;
using BMDControlClient;
using Microsoft.Extensions.Caching.Memory;
using SolTechnology.Avro;
using Storage;

namespace BMD.Scan;

public record CachedScanData
{
    public IEnumerable<List<RawImageData>> Data { get; set; }
}

public record PixelData
{
    public ushort Bin0;
    public ushort Bin1;
    public ushort Bin2;
    public ushort Bin3;
    public ushort Bin4;
}

public record FrameData
{
    public PixelData[] Pixels = new PixelData[64];
    public ushort Status;
    public ushort CheckSum;
}

public record OneRow
{
    public FrameData[] Row;
}

public record FullData
{
    public OneRow[] Rows;
}

public class ScanDataHandler: IDisposable
{
    private readonly IScanFlow _scanService;
    private readonly IDisposable _rawDataHandler;
    private readonly ILogger<ScanDataHandler> _logger;
    private readonly IMemoryCache _cache;
    private Dictionary<string, CachedScanData> _innerCache = new();

    public ScanDataHandler(IScanFlow scanService, ILogger<ScanDataHandler> logger, IMemoryCache cache)
    {
        _scanService = scanService;
        _logger = logger;
        _cache = cache;
        _rawDataHandler = _scanService.RawImageDataStream().Subscribe(
             CacheRawData,
            exception =>
            {
                _logger.LogError("Save data handler error: {E}", exception);
            });

        _scanService.ScanResultEvents().Subscribe( async r =>
        {
            try
            {
                await SaveRawData(r.ScanId);
            }
            catch (Exception e)
            {
                _logger.LogError("save file failed: {E}", e);
            }

        });
    }

    private void CacheRawData((List<RawImageData>, ((Guid, RowScanFinished), StartScanReq)) data)
    {
        // _logger.LogInformation("cache data");
        var (oneRowData, ((reconId, result), scanParam)) = data;
        try
        {
            var key = result.ScanId;
            if (_innerCache.ContainsKey(key))
            {
                _innerCache[key].Data = _innerCache[key].Data.Append(data.Item1);
            }
            else
            {
                _innerCache.Add(key, new CachedScanData{Data = Enumerable.Empty<List<RawImageData>>().Append(data.Item1)});
            }
        }
        catch (Exception e)
        {
            _logger.LogError(e.Message);
        }

        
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
                
                Bin0 = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start, 2)),
                Bin1 = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 2, 2)),
                Bin2 = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 4, 2)),
                Bin3 = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 6, 2)),
                Bin4 = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(start + 8, 2))
            };
        }

        frame.Status = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(1276, 2));
        frame.CheckSum = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(1278, 2));

        return frame;
    }

    private async Task SaveRawData(string scanId)
    {
        if (!_innerCache.ContainsKey(scanId))
        {
            _logger.LogWarning("save raw data error, key {Key} is not fount in cache", scanId);
            return;
        }

        var data = _innerCache[scanId].Data;
        // save data in avro format
        var rows = data
            .Select(row => row.Select(RawImageData2FrameData).ToArray())
            .Select(d => new OneRow{Row = d})
            .ToArray();
        var fullData = new FullData { Rows = rows };
        var b = AvroConvert.Serialize(fullData);
        var stream = new MemoryStream(b);
        
        // todo upload to storage
        var dst = File.Create($"/tmp/bmd/{scanId}.avrc");
        await stream.CopyToAsync(dst);
        stream.Close();
        dst.Close();
    }

    public void Dispose()
    {
        _rawDataHandler.Dispose();
    }
}