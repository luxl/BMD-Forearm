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
    private Dictionary<string, CachedScanData> _innerCache = new();  // key is recon-id
    private Dictionary<string, string> _scanReconMap = new();  // scan id and its current recon-id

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
                await SaveRawData(r.ScanId, _scanReconMap[r.ScanId]);
                // clear cached raw data
                _innerCache.Clear();
                _scanReconMap.Clear();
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
        
        // add scan-id and recon-id map
        if (_scanReconMap.ContainsKey(result.ScanId))
        {
            _scanReconMap[result.ScanId] = reconId.ToString();
        }
        else
        {
            _scanReconMap.Add(result.ScanId, reconId.ToString());
        }
        
        try
        {
            var key = reconId.ToString();
            if (_innerCache.ContainsKey(key))
            {
                _innerCache[key].Data = _innerCache[key].Data.Append(oneRowData);
            }
            else
            {
                _innerCache.Add(key, new CachedScanData{Data = Enumerable.Empty<List<RawImageData>>().Append(oneRowData)});
            }
        }
        catch (Exception e)
        {
            _logger.LogError(e.Message);
        }

        
    }

    private async Task SaveRawData(string scanId, string reconId)
    {
        using var scope = _serviceProvider.CreateScope();
        await using var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        if (!_innerCache.ContainsKey(reconId))
        {
            _logger.LogWarning("save raw data error, key {Key} is not fount in cache", reconId);
            return;
        }

        var data = _innerCache[reconId].Data;

        var blobId = Guid.NewGuid();
        try
        {
            await _rawDataSaver.SaveWholeRawData(blobId, data);
            _innerCache.Remove(reconId);  // delete cached data after saved
        }
        catch (Exception e)
        {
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