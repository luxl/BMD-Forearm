using BMD.SignalRHub;
using System.Drawing;
using System.Drawing.Imaging;

namespace BMD.Camera
{
    public class CameraException(string msg) : Exception(msg)
    {
    }

    public class CameraService(IPushVideo videoPusher) : ICamera
    {
        private readonly OkApi okApi = new();
        private static int width = 0;
        private static int height = 0;
        private static int Stride = 0;

        unsafe static private bool BCapture(int hBoard)
        {
            fixed (int* p1 = &width, p2 = &height, p3 = &Stride)
            {
                //使用fixed获得采集图像BUFFER宽，高，跨距
                _ = OkApi.okGetTargetInfo(hBoard, 1, 0, (short*)p1, (short*)p2, (int*)p3);
            }
            return true;
        }

        private static bool ECapture(int hBoard)
        {
            OkApi.okSetSeqCallback(hBoard, null, null, null);
            OkApi.okStopCapture(hBoard);
            return true;
        }

        private async void DCapture(int hBoard, int no)
        {
            Console.WriteLine(no);
            //mShowBox.Image = null;
            //得到采集到的数据
            nint addr = OkApi.okGetBufferAddr(hBoard, no);
            /*在此添加图像处理函数*/
            //pDat = (byte *)addr;

            //二值算法
            /*for (jH = 0; jH < height; jH++){
                for (iW = 0; iW < width; iW++){
                    PointValue  = * (Int32*)(pDat + jH * Stride + iW * 4);
                    if (PointValue > 32768)
                    {
                        *(Int32*)(pDat + jH * Stride + iW * 4) = 65535;
                    }
                    else
                    {
                        *(Int32*)(pDat + jH * Stride + iW * 4) = 0;
                    }

                }
            }*/

            /*以下为显示图像用*/
            //根据采集目标的宽高，建立image对象，
            //if (MyImage != null) {
            //    MyImage.Dispose();
            // }

            using System.Drawing.Image image = new Bitmap(
                width,
                height,
                Stride,
                PixelFormat.Format24bppRgb,
                addr);
            using var stream = new MemoryStream();

            image.Save(stream, ImageFormat.Webp);
            var vdata = new VideoData
            {
                Time = DateTimeOffset.Now,
                Data = stream.ToArray()
            };
            await videoPusher.PushVideoAsync(vdata);
        }

        unsafe public void LoadCamera()
        {
            //TODO need change
            Int32 iIndex = -1;

            okApi.hBoard = (Int32)OkApi.okOpenBoard(&iIndex);
            if (okApi.hBoard <= 0)
            {
                throw new CameraException("采集卡错误");
            }
        }

        public void OpenCamera()
        {
            LoadCamera();

            //判断是否有信号源信息
            var outputFreq = OkApi.okGetSignalParam(okApi.hBoard, OkApi.SIGNAL_VIDEOEXIST);
            Int32 Ret = 0;

            if (outputFreq > 0)
            {
                //设置采集buffer格式为rgb888
                OkApi.okSetCaptureParam(okApi.hBoard, 4, 1);//CAPTURE_BUFRGBFORMAT
                OkApi.okSetSeqCallback(okApi.hBoard, BCapture, DCapture, ECapture);

                Ret = OkApi.okCaptureTo(okApi.hBoard, OkApi.BUFFER, (Int32)0, (Int32)(-1));
            }
            if (Ret <= 0)
            {
                Ret = OkApi.okGetLastError();
                throw new CameraException("采集没有开始" + Ret.ToString());
            }
        }

        public void CloseCamera()
        {
            if (okApi.hBoard <= 0)
            {
                throw new CameraException("采集卡错误");
            }
            //do next            
            //设置回调函数
            //    okapi32.okSetSeqCallback(okApi.hBoard, null, null, null);
            //停止采集
            OkApi.okStopCapture(okApi.hBoard);

            var result = OkApi.okCloseBoard(okApi.hBoard);

            if (!result)
            {
                throw new CameraException("采集卡关闭错误");
            }
        }
    }
}
