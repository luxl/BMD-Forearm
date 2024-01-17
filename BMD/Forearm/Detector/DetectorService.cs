using BMD.Forearm.OkImageCapture;
using BMD.OkImageCapture;
using BMD.SignalRHub;
using System.Drawing;
using System.Drawing.Imaging;

namespace BMD.Forearm.Camera
{
    public class CameraException(string msg) : Exception(msg)
    {
    }

    public class DetectorService(IPushVideo videoPusher) : OkImageCaptureService(-1)
    {
        public override async void CaptureHandler(System.Drawing.Image image)
        {
            using var stream = new MemoryStream();

            image.Save(stream, ImageFormat.Webp);

            var vdata = new VideoData
            {
                Time = DateTimeOffset.Now,
                Data = stream.ToArray()
            };
            await videoPusher.PushVideoAsync(vdata);
        }
    }
}
