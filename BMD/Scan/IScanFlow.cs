using BMDControlClient;

namespace BMD.Scan;

public record TableMovingState
{
    public Guid ScanId { get; init; }
};
public record WaitingAutoPositionState: TableMovingState;
public record AutoPositioningState : TableMovingState;
public record AutoPositionDoneState : TableMovingState;
public record AutoPositionFailed : TableMovingState;
public record ResettingState : TableMovingState;
public record ResetDoneState : TableMovingState;
public record ResetFailedState : TableMovingState;

public record BmdScanState
{
    public Guid ReconId { get; init; }
    public Guid ScanId { get; init; }

    public bool IsBusy()
    {
        return this switch
        { 
            WaitingLocatingState or WaitingStartScanState or StartingState or 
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


public record WaitingLocatingState: BmdScanState;
public record WaitingStartScanState : BmdScanState { }

public record StartingState : BmdScanState { }

public record StartFailed : BmdScanState { }

public record ScanningState : BmdScanState { }

public record PausingState : BmdScanState;

public record PausedState : BmdScanState { }

public record WaitingMachineStopState : BmdScanState { }

public record ScanSucceedState : BmdScanState { }

public record ScanFailedState : BmdScanState
{
    public int Code { get; init; }
    public string? ErrMsg { get; init; }
}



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
    public IObservable<TableMovingState> TableMovingStateStream();
}