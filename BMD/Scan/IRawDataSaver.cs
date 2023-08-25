using BMDControlClient;
using Parquet;

namespace BMD.Scan;

// different detectors has different data formats
public interface IRawDataSaver
{
    public Task SaveWholeRawData(Guid blobId, IEnumerable<IEnumerable<RawImageData>> allData);
    // public Task SaveOneRowRawData(IEnumerable<RawImageData> oneRowData);
}