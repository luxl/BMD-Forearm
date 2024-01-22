namespace BMD.Forearm.Tube
{
    public interface ITubePortControl<P>
    {
        public void OpenPort();
        public void ClosePort();
        public void SendData(byte[] data);
        public void Start(P payload);
        public void Stop();
    }
}
