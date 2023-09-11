using BMDControlClient;
using Parquet;
using Parquet.Schema;

namespace BMD.Scan;

// different detectors has different data formats
public interface IRawDataSaver
{
    public ParquetSchema Schema { get; }
    public Task SaveWholeRawData(Guid blobId, IEnumerable<IEnumerable<RawImageData>> allData);
    public Task SaveOneRowRawData(IEnumerable<RawImageData> oneRowData, ParquetWriter writer);
}