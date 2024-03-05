namespace BMDDevice.Service.Camera
{
    public interface IPushVideo
    {
        public Task PushVideoAsync<T>(T data, CancellationToken cancellation = default);
    }

    public class MokePushVideo : IPushVideo
    {
        private static int count = 0;
        public async Task PushVideoAsync<T>(T data, CancellationToken cancellation = default)
        {


            //await File.WriteAllBytesAsync(, );

        }
    }
}
