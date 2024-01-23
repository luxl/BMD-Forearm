using BMD.Forearm.Tube;
using BMD.OkImageCapture;
using BMD.SignalRHub;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Text.RegularExpressions;

namespace BMD.Forearm.Detector
{
    public class DetectorService(IPushVideo videoPusher, ITubePortControl<TubePayload> tubePortControl) : IDetector<TubePayload>
    {
        private readonly OkApi okApi = new();
        private readonly int boardIndex = 1;
        private static int width = 0;
        private static int height = 0;
        private static int Stride = 0;

        unsafe public void Load()
        {
            fixed (int* index = &boardIndex)
            {
                okApi.hBoard = (int)OkApi.okOpenBoard(index);
            }

            if (okApi.hBoard <= 0)
            {
                throw new Exception("采集卡错误");
            }
        }

        unsafe static private bool BCapture(int hBoard)
        {
            fixed (int* p1 = &width, p2 = &height, p3 = &Stride)
            {
                //使用fixed获得采集图像BUFFER宽，高，跨距
                _ = OkApi.okGetTargetInfo(hBoard, 1, 0, (short*)p1, (short*)p2, p3);
            }
            return true;
        }

        private async void DoCapture(int hBoard, int no, Action<System.Drawing.Image> captureHandler)
        {
            Debug.WriteLine($"DCpture {no}");
            //得到采集到的数据
            nint addr = OkApi.okGetBufferAddr(hBoard, no);
            /*在此添加图像处理函数*/

            using System.Drawing.Image image = new Bitmap(
                width,
                height,
                Stride,
                PixelFormat.Format24bppRgb,
                addr);

            captureHandler(image);
        }

        public void CaptureLowEnergy (int hBoard, int no)
        {
            DoCapture(hBoard,no, image =>
            {
                var saveFile = Path.Combine("C:\\Users\\abell\\Desktop\\Dev\\新建文件夹\\bmdrawdetectimage\\low", no.ToString());
                image.Save(saveFile);
            });
        }

        public void CaptureHighEnergy(int hBoard, int no)
        {
            DoCapture(hBoard, no, image =>
            {
                var saveFile = Path.Combine("C:\\Users\\abell\\Desktop\\Dev\\新建文件夹\\bmdrawdetectimage\\high", no.ToString());
                image.Save(saveFile);
            });
        }
        
        private bool EndCapture(int hBoard)
        {
            OkApi.okSetSeqCallback(hBoard, null, null, null);
            return true;
        }

        public void DoDetect(TubePayload payload)
        {
            Task.Run(() =>
            {
                StartDetect(payload);
                Thread.Sleep(payload.EnergyLowExplosureTime + payload.EnergySwitchTime + payload.EnergyHighExplosureTime + TimeSpan.FromSeconds(1));
                StopDetect();
            });
        }
        public void CaptureInTime(TimeSpan capTime, DoCapture doCapture)
        {
            var outputFreq = OkApi.okGetSignalParam(okApi.hBoard, OkApi.SIGNAL_VIDEOEXIST);

            if (outputFreq > 0)
            {
                //设置采集buffer格式为rgb888
                OkApi.okSetCaptureParam(okApi.hBoard, OkApi.CAPTURE_BUFRGBFORMAT, OkApi.FORM_GRAY888);//CAPTURE_BUFRGBFORMAT
                OkApi.okSetSeqCallback(okApi.hBoard, BCapture, doCapture, EndCapture);

                var Ret = OkApi.okCaptureTo(okApi.hBoard, OkApi.BUFFER, 0, -1);
                if (Ret <= 0)
                {
                    Ret = OkApi.okGetLastError();
                    throw new Exception("采集没有开始" + Ret.ToString());
                }
            }
            Thread.Sleep(capTime);
            OkApi.okStopCapture(okApi.hBoard);
        }

        public void StartDetect(TubePayload payload)
        {
            Load();

            var switchBackup = payload.EnergySwitchTime / 10;

            Task.Run(() => CaptureInTime(payload.EnergyLowExplosureTime + switchBackup, CaptureLowEnergy));
            Task.Run(() => 
            {
                Thread.Sleep(payload.EnergyLowExplosureTime + payload.EnergySwitchTime - switchBackup);
                CaptureInTime(payload.EnergyHighExplosureTime + switchBackup, CaptureHighEnergy);
            });

            tubePortControl.Start(payload);
        }

        public void StopDetect()
        {
            if (okApi.hBoard <= 0)
            {
                throw new Exception("采集卡错误");
            }
            OkApi.okStopCapture(okApi.hBoard);

            var result = OkApi.okCloseBoard(okApi.hBoard);

            if (!result)
            {
                throw new Exception("采集卡关闭错误");
            }

            tubePortControl.Stop();
        }
        public void ReDetect()
        {
            throw new NotImplementedException();
        }

        public enum DeviationStatus
        {
            Ok,
            Cali,
            Fail
        }
        public DeviationStatus CheckDeviation(double deviation)
        {
            throw new NotImplementedException();
        }
    }
}
