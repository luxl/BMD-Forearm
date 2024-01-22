namespace BMD.Forearm.Detector
{
    public interface IDetector<P>
    {
        public void DoDetect(P payload);
        public void StartDetect(P payload);
        public void StopDetect ();
    }
}
