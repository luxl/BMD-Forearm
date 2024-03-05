namespace BMD.Forearm.Camera
{
    // Camrea 现在不走后端了，但是前端还会调接口所以不要删
    public interface ICamera
    {
        public void OpenCamera();
        public void CloseCamera();
    }
}
