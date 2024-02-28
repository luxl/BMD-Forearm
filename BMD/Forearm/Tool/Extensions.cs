using BMD.Scan;
using BMD.SignalRHub;
using FSharpPlus.Data;
using System.Reactive.Linq;

namespace BMD.Forearm.Tool
{
    public static class Extensions
    {
        public static string BmdScanStateToString(this BmdScanState state)
        {
            return state switch
            {
                WaitingLocatingState => "waiting-locating",
                WaitingStartScanState => "waiting-start-scan",
                StartingState => "starting",
                StartFailed => "start-failed",
                ScanningState => "scanning",
                PausingState => "pausing",
                PausedState => "paused",
                WaitingMachineStopState => "waiting-stop",
                ScanSucceedState => "succeed",
                ScanFailedState => "failed",
                _ => throw new ArgumentOutOfRangeException(nameof(state), $"unknown BmdScanState {state.GetType()}")
            };
        }

        public static Task NotifyScanState(this EventNotificator notificator, BmdScanState state)
        {
            return notificator.Notify(new ServerScanState
            {
                ScanId = state.ScanId.ToString(),
                State = state.BmdScanStateToString()
            });
        }

        public static StartingState ToStartState(this BmdScanState scanState)
            => new()
            {
                ScanId = scanState.ScanId,
                ReconId = scanState.ReconId,
            };

        public static ScanningState ToScanningState(this BmdScanState scanState)
            => new()
            {
                ScanId = scanState.ScanId,
                ReconId = scanState.ReconId,
            };

        public static ScanSucceedState ToScanSucceedState(this BmdScanState scanState)
            => new()
            {
                ScanId = scanState.ScanId,
                ReconId = scanState.ReconId,
            };
        public static ScanFailedState ToScanScanFailedState(this BmdScanState scanState, int code, string? errMsg)
            => new()
            {
                ScanId = scanState.ScanId,
                ReconId = scanState.ReconId,
                Code = code,
                ErrMsg = errMsg
            };

        public static WaitingMachineStopState ToStopState(this BmdScanState scanState)
            => new()
            {
                ScanId = scanState.ScanId,
                ReconId = scanState.ReconId,
            };
        public static IObservable<BmdScanState> CatchReuturnFail(this IObservable<BmdScanState> scanStateOb, BmdScanState scanStateTmp)
            => scanStateOb.Catch<BmdScanState, Exception>(e =>
                                Observable.Return(scanStateTmp.ToScanScanFailedState(-1, e.Message))
                            );
    }
}
