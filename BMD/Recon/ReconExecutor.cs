using BMD.Scan;
using BMDControlClient;
using Parquet;

namespace BMD.Recon;

public record RawDataConfig
{
    public string DataPath { get; init; }
}

public record CollimatorConfig{}

public record GeometryConfig
{
    public CollimatorConfig Collimator { get; init; }
    
}

public record ReconConfig
{
    public Guid ScanId { get; init; }
    public Guid ReconId { get; init; }
    public RawDataConfig RawData { get; init; }
    
}

public class ReconExecutor(IServiceProvider serviceProvider, ILogger<FakeImageReconExecutor> logger, IRawDataSaver dataSaver): IReconExecutor
{
    public async Task<BmdAndCompositionImage> DoRecon(IEnumerable<RawImageData> rowData, Guid reconId, ScanContext scanContext)
    {
        // save scan data to temp folder
        var path = Path.Join(Path.GetTempPath(), "bmd-raw");
        if (!Directory.Exists(path))
        {
            Directory.CreateDirectory(path);
        }

        var filePath = Path.Join(path, $"{reconId}.parquet");
        var isAppend = File.Exists(filePath);
        await using (var stream = File.Open(filePath, FileMode.OpenOrCreate))
        {
            using (var writer = await ParquetWriter.CreateAsync(dataSaver.Schema, stream, append:isAppend))
            {
                await dataSaver.SaveOneRowRawData(rowData, writer);
            }
        }
        
        // call recon program, handling recon exception
        
        
        // read recon result
        throw new NotImplementedException();
    }
}