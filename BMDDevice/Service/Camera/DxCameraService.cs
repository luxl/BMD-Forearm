/*using DxMediaApiModule;
using FFmpeg.AutoGen;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;
using System.Diagnostics;
//using System.Drawing;
using System.Runtime.InteropServices;

namespace BMDDevice.Service.Camera
{
    public class DxCameraException(string msg) : Exception(msg) { }

    public class DxCameraService : ICamera
    {
        private int cardN = 1;
        private nint? deviceHandlerValue;
        private readonly int width = 640;
        private readonly int height = 480;
        private readonly int colorSpace = 2;
        private readonly int frameRate = 25;

        private readonly IPushVideo _videoPusher;
        public DxCameraService(IPushVideo videoPusher)
        {
            DxMediaApi.DXInitialize();
            _videoPusher = videoPusher;
            //int cardNo = DxMediaApi.DXGetDeviceCount();
            ffmpeg.avdevice_register_all();
        }

        private void EnsureApiReturnOk(string pname, int errorCode)
        {
            if (errorCode != 0)
            {
                throw new DxCameraException($"Fail to do {pname} with error code {errorCode}");
            }
        }

        unsafe private void VideoCallback(
            nint buffer,
            int colorSpaceValue,
            int width,
            int height,
            int bytesWidthValue,
            nint context)
        {
            var buffSize = width * height * 3;
            nint RgbBuf = Marshal.AllocHGlobal(buffSize);

            var convResult = DxMediaApi.DXConvertYUVtoRGBEx(
                buffer,
                RgbBuf,
                width,
                height,
                false,
                false);

            if (convResult != 0)
            {
                Debug.WriteLine($"VideoCallback Error : {convResult}");
                // TODO
            }

            byte[] pData = new byte[width * height * 3];
            Marshal.Copy(RgbBuf, pData, 0, pData.Length);
            var img = Image.LoadPixelData<Rgb24>(pData, width, height);

            // Create output video file
            AVFormatContext* outputFormatContext = null;
            if (ffmpeg.avformat_alloc_output_context2(&outputFormatContext, null, null, outputVideoPath) != 0)
            {
                Console.WriteLine("Error creating output video file.");
                return;
            }

            // Add video stream to output file
            AVStream* videoStream = ffmpeg.avformat_new_stream(outputFormatContext, null);
            if (videoStream == null)
            {
                Console.WriteLine("Error creating video stream.");
                return;
            }



            VideoFileWriter writer = new VideoFileWriter();

            ///using var bmp = imgdata.ToBitmap();

            //using var memo = new MemoryStream();
            *//*            var imageEncoder = image.GetConfiguration().ImageFormatsManager.FindEncoder(PngFormat.Instance);

                        using var vFWriter = new VideoFileWriter();
            *//*

            //bmp.Save(memo, new PngEncoder());

            var settings = new VideoEncoderSettings(width: width, height: height, framerate: frameRate, codec: VideoCodec.VP9)
            {
                EncoderPreset = EncoderPreset.Fast
            };
            var filePath = $"C:\\Users\\inno E 02\\Desktop\\test\\data\\camera\\vid.webp";
            using var file = MediaBuilder.CreateContainer(filePath).WithVideo(settings).Create();
            file.Video.AddFrame(imgdata);

            Task.Run(async () => await _videoPusher.PushVideoAsync(Array.Empty<int>()));
        }

        private static DxMediaApi.TfnRawVideoCallback AliveVideoCallback;

        public void OpenCamera()
        {
            int errorCode = 0;

            deviceHandlerValue = DxMediaApi.DXOpenDevice(cardN, ref errorCode);

            if (deviceHandlerValue is null || errorCode != 0)
            {
                throw new DxCameraException($"Fail to open device with error code {errorCode}");
            }

            var deviceHandler = deviceHandlerValue.Value;

            EnsureApiReturnOk("DXSetVideoPara", DxMediaApi.DXSetVideoPara(deviceHandler, (int)DxMediaApi.VideoStandard.PAL, colorSpace, width, height, frameRate));

            EnsureApiReturnOk("DXDeviceRun", DxMediaApi.DXDeviceRun(deviceHandler));

            AliveVideoCallback = new DxMediaApi.TfnRawVideoCallback(VideoCallback);
            EnsureApiReturnOk("DXStartRawVideoCallback", DxMediaApi.DXStartRawVideoCallback(deviceHandler, AliveVideoCallback, cardN));
            //throw new NotImplementedException();
        }
        public void CloseCamera()
        {
            if (deviceHandlerValue is null)
            {
                throw new DxCameraException($"Fail to close device as deviceHandlerValue is null");
            }
            EnsureApiReturnOk("DXStopCapture", DxMediaApi.DXStopCapture(deviceHandlerValue.Value));
            EnsureApiReturnOk("DXCloseDevice", DxMediaApi.DXCloseDevice(deviceHandlerValue.Value));
        }
    }
}
*/