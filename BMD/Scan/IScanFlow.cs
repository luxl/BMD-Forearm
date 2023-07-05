using BMDControlClient;

namespace BMD.Scan;

public enum CurrentScanState
{
    Idle,
    // Preparing,
    Scanning,
    Paused,
    Resuming,
    Stopping
}

public record ScanState
{
    public Guid ScanId { get; init; }
    public CurrentScanState CurrentScanState { get; init; }
}

public interface IScanFlow
{
    public void StartScan(Guid scanId, StartScanReq scanReq);
    public void PauseCurrentScan(Guid scanId);
    public void ResumeCurrentScan(Guid scanId);
    public void StopCurrentScan(Guid scanId);
    public IObservable<(List<RawImageData>, (RowScanFinished, StartScanReq))> RawImageDataStream();
    public IObservable<RowScanFinished> RowScanFinishedEvents();
    public IObservable<ScanResult> ScanResultEvents();
}