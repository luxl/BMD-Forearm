using System.Buffers.Binary;
using BMDControlClient;
using DataModel;
using LinqToDB;
using Microsoft.Extensions.Caching.Memory;
using Parquet.Schema;
using SolTechnology.Avro;
using Storage;

namespace BMD.Scan;

public record CachedScanData
{
    public IEnumerable<List<RawImageData>> Data { get; set; }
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
    private readonly IRawDataSaver _rawDataSaver;
    private readonly IServiceProvider _serviceProvider;
    private readonly IScanFlow _scanService;
    private readonly IDisposable _rawDataHandler;
    private readonly ILogger<ScanDataHandler> _logger;
    private readonly IMemoryCache _cache;
    private Dictionary<string, CachedScanData> _innerCache = new();

    public ScanDataHandler(IScanFlow scanService, ILogger<ScanDataHandler> logger, IMemoryCache cache, IServiceProvider serviceProvider, IRawDataSaver rawDataSaver)
    {
        _scanService = scanService;
        _logger = logger;
        _cache = cache;
        _serviceProvider = serviceProvider;
        _rawDataSaver = rawDataSaver;
        _rawDataHandler = _scanService.OneRowRawImageDataStream().Subscribe(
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
        // cache key can not be scan-id, as the same scan can be scan for multiple times
        // if you must use scan-id, remember to clear the cache when scan data is saved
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

    private async Task SaveRawData(string scanId)
    {
        using var scope = _serviceProvider.CreateScope();
        await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        if (!_innerCache.ContainsKey(scanId))
        {
            _logger.LogWarning("save raw data error, key {Key} is not fount in cache", scanId);
            return;
        }

        var data = _innerCache[scanId].Data;

        var blobId = Guid.NewGuid();
        try
        {
            await _rawDataSaver.SaveWholeRawData(blobId, data);
        }
        catch (Exception e)
        {
            _innerCache.Remove(scanId);  // delete cached data after saved
            _logger.LogError("save raw data failed, {E}", e);
        }
        
        
        
        // update db
        await db.Scan.ScanResults.InsertOrUpdateAsync(() => new ScanSchema.ScanResult
            {
                Id = Guid.Parse(scanId),
                RawDataBlobId = blobId,
                ResultEnergyImageId = default
            },
            result => new ScanSchema.ScanResult
            {
                Id = Guid.Parse(scanId), 
                RawDataBlobId = blobId,
                ResultEnergyImageId = result.ResultEnergyImageId
            });
        
        return;
        // save data in avro format
        // var rows = data
        //     .Select(row => row.Select(RawImageData2FrameData).ToArray())
        //     .Select(d => new OneRow{Row = d})
        //     .ToArray();
        // var fullData = new FullData { Rows = rows };
        // var b = AvroConvert.Serialize(fullData);
        // var stream = new MemoryStream(b);
        //
        // // todo upload to storage
        // var dst = File.Create($"/tmp/bmd/{scanId}.avrc");
        // await stream.CopyToAsync(dst);
        // stream.Close();
        // dst.Close();
    }

    public void Dispose()
    {
        _rawDataHandler.Dispose();
    }
}