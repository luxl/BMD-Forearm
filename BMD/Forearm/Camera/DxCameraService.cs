using BMD.SignalRHub;
using System.Diagnostics;
using System.Drawing;
using System.Runtime.InteropServices;
using VideoTestDemo;

namespace BMD.Forearm.Camera
{
    public class DxCameraException(string msg) : Exception(msg) { }

    public class DxCameraService : ICamera
    {
        private int cardN = 1;
        private nint? deviceHandlerValue;

        private readonly IPushVideo _videoPusher;
        public DxCameraService(IPushVideo videoPusher) { 
            DxMediaApi.DXInitialize();
            _videoPusher = videoPusher;
            //int cardNo = DxMediaApi.DXGetDeviceCount();

        }

        private void EnsureApiReturnOk(string pname, int errorCode)
        {
            if (errorCode != 0)
            {
                throw new DxCameraException($"Fail to do {pname} with error code {errorCode}");
            }
        }

        private async void VideoCallback(
            IntPtr buffer, 
            int colorSpaceValue,
            int width, 
            int height, 
            int bytesWidthValue, 
            IntPtr context)
        {
            var buffSize = width * height * 3;
            IntPtr RgbBuf = Marshal.AllocHGlobal(buffSize);

            var convResult = DxMediaApi.DXConvertYUVtoRGBEx(
                buffer,
                RgbBuf,
                width,
                height,
                false,
                false);

            if(convResult!=0)
            {
                Debug.WriteLine($"VideoCallback Error : {convResult}");
                // TODO
            }

            byte[] pData = new byte[width * height * 3];
            Marshal.Copy(RgbBuf, pData, 0, pData.Length);

            using Bitmap bmp = new Bitmap(width, height, System.Drawing.Imaging.PixelFormat.Format24bppRgb);
            if (pData != null)
            {
                //构造一个位图数组进行数据存储
                byte[] rgbvalues = new byte[pData.Length];

                //对每一个像素的颜色进行转化
                for (int i = 0; i < rgbvalues.Length; i += 3)
                {
                    rgbvalues[i] = pData[i];
                    rgbvalues[i + 1] = pData[i + 1];
                    rgbvalues[i + 2] = pData[i + 2];
                }

                //位图矩形
                Rectangle rect = new Rectangle(0, 0, bmp.Width, bmp.Height);
                //以可读写的方式将图像数据锁定
                System.Drawing.Imaging.BitmapData bmpdata = bmp.LockBits(rect, System.Drawing.Imaging.ImageLockMode.ReadWrite, bmp.PixelFormat);
                //得到图形在内存中的首地址
                IntPtr ptr = bmpdata.Scan0;

                //将被锁定的位图数据复制到该数组内
                //System.Runtime.InteropServices.Marshal.Copy(ptr, rgbvalues, 0, imgBGR.Length);
                //把处理后的图像数组复制回图像
                System.Runtime.InteropServices.Marshal.Copy(rgbvalues, 0, ptr, pData.Length);
                //解锁位图像素
                bmp.UnlockBits(bmpdata);
            }

            using var memo = new MemoryStream();

            bmp.Save(memo, System.Drawing.Imaging.ImageFormat.Webp);

            await _videoPusher.PushVideoAsync(memo);
        }

        public void OpenCamera()
        {
            int errorCode = 0;

            deviceHandlerValue = DxMediaApi.DXOpenDevice(cardN, ref errorCode);

            if(deviceHandlerValue is null)
            {
                throw new DxCameraException($"Fail to open device with error code {errorCode}");
            }

            var deviceHandler = deviceHandlerValue.Value;
            EnsureApiReturnOk("DXSetVideoPara", DxMediaApi.DXSetVideoPara(deviceHandler, (int)DxMediaApi.VideoStandard.NTSC, 2, 824, 824, 30));
            EnsureApiReturnOk("DXDeviceRun", DxMediaApi.DXDeviceRun(deviceHandler));
            EnsureApiReturnOk("DXStartRawVideoCallback", DxMediaApi.DXStartRawVideoCallback(deviceHandler, VideoCallback, cardN));
            //throw new NotImplementedException();
        }
        public void CloseCamera()
        {
            if(deviceHandlerValue is null)
            {
                throw new DxCameraException($"Fail to close device as  deviceHandlerValue is null");
            }
            EnsureApiReturnOk("DXStopCapture", DxMediaApi.DXStopCapture(deviceHandlerValue.Value));
            EnsureApiReturnOk("DXCloseDevice", DxMediaApi.DXCloseDevice(deviceHandlerValue.Value));
        }
    }
}
