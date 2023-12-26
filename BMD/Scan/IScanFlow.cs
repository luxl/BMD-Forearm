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
    public Guid ReconId { get; init; }
    public Guid ScanId { get; init; }

    public bool IsBusy()
    {
        return this switch
        {
            ResetDoneState or ResetFailedState or WaitingAutoPositionState or WaitingStartScanState or StartingState or 
                StartFailed or ScanSucceedState or ScanFailedState => false,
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

public record WaitingAutoPositionState: BmdScanState;

public record AutoPositioningState : BmdScanState;

public record AutoPositionFailed : BmdScanState;

public record WaitingStartScanState : BmdScanState { }

public record StartingState : BmdScanState { }

public record StartFailed : BmdScanState { }

public record ScanningState : BmdScanState { }

public record PausedState : BmdScanState { }

public record WaitingMachineStopState : BmdScanState { }

public record ScanSucceedState : BmdScanState { }

public record ScanFailedState : BmdScanState
{
    public int Code { get; init; }
    public string? ErrMsg { get; init; }
}

public record ResettingState : BmdScanState;

public record ResetDoneState : BmdScanState;

public record ResetFailedState : BmdScanState;

public interface IScanFlow
{
    public Task ResetTable(Guid scanId);
    public Task AutoPrepareXYPosition(Guid scanId, string scanType);
    public Task StartScan(Guid scanId, Guid reconId, StartScanReq scanReq, CancellationToken token);
    public Task PauseCurrentScan(Guid scanId);
    public Task ResumeCurrentScan(Guid scanId);
    public Task StopCurrentScan(Guid scanId);
    public IObservable<(List<RawImageData>, ((Guid, RowScanFinished), StartScanReq))> OneRowRawImageDataStream();
    public IObservable<RowScanFinished> RowScanFinishedEvents();
    public IObservable<ScanResult> ScanResultEvents();
    public IObservable<BmdScanState> ScanStateStream();
}