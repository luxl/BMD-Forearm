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

public record BmdScanState
{
    public bool IsBusy()
    {
        return this switch
        {
            IdleState or ScanSucceedState or ScanFailedState  => false,
            _ => true
        };
    }

    public bool IsScanning()
    {
        return this switch
        {
            ScanningState => true,
            _ => false
        };
    }

    public bool IsPaused()
    {
        return this switch
        {
            PausedState => true,
            _ => false
        };
    }
}

public record IdleState : BmdScanState{}

public record StartingState : BmdScanState
{
    public Guid ScanId { get; init; }
}

public record StartFailed
{
    public Guid ScanId { get; init; }
}

public record ScanningState : BmdScanState
{
    public Guid ScanId { get; init; }
}

public record PausedState : BmdScanState
{
    public Guid ScanId { get; init; }
}

public record WaitingMachineStopState : BmdScanState
{
    public Guid ScanId { get; init; }
}

public record ScanSucceedState : BmdScanState
{
    public Guid ScanId { get; init; }
}

public record ScanFailedState : BmdScanState
{
    public Guid ScanId { get; init; }
    public int Code { get; init; }
    public string? ErrMsg { get; init; }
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