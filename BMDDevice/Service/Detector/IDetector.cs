namespace BMDDevice.Service.Detector
{
    public interface IDetector<P,R>
    {
        public Task<R> DoDetect(P payload);
        public Task<R> StartDetect(P payload);
        public void StopDetect();
    }
}
