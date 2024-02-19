using System.Globalization;
using BMDControlClient;
using Parquet;
using Parquet.Schema;

namespace BMD.Scan;

public class VplusDetectorDataSaver: IRawDataSaver
{
    public ParquetSchema Schema { get; }
    public async Task SaveWholeRawData(Guid blobId, IEnumerable<IEnumerable<RawImageData>> allData)
    {
        return;
    }

    public async Task SaveOneRowRawData(IEnumerable<RawImageData> oneRowData, ParquetWriter writer)
    {
        var path = Path.Join(Path.GetTempPath(), "vplus-detector");
        if (!Directory.Exists(path))
        {
            Directory.CreateDirectory(path);
        }

        var rawDataPath = Path.Join(path, DateTime.Now.ToString(CultureInfo.CurrentCulture));
        await using var stream = File.Open(rawDataPath, FileMode.Create);
        foreach (var da in oneRowData)
        {
            await stream.WriteAsync(da.Data.ToByteArray());
        }

        await stream.FlushAsync();
    }
}