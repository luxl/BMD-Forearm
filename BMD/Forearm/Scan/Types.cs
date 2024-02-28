using BMD.Scan;

namespace BMD.Forearm.Scan
{
    public interface IForearmScanFlow : IScanFlow
    {
        public IObservable<DetectorReturn> ImageDataStream();
    }

    public class StopScanException() : Exception { }
}
