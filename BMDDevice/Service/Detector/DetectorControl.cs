using DxMediaApiModule;
using System.Drawing;

namespace BMDDevice.Service.Detector
{
    public class DetectorException(string msg) : Exception(msg) { }

    public class DetectorControl
    {
        public nint DeviceHandler { get; }
        private readonly int cardN = 0;

        private readonly Size defSize = new (768,576);
        public const int defFrameRate = 2;
        private bool deviceUsing = false;
        private readonly object locker = new ();

        public DetectorControl()
        {
            EnsureApiReturnOk("DXInitialize", DxMediaApi.DXInitialize());
            int errorCode = 0;

            DeviceHandler = DxMediaApi.DXOpenDevice(cardN, ref errorCode);
            if (errorCode != 0)
            {
                throw new DetectorException($"Fail to open device with error code {errorCode}");
            }

            EnsureApiReturnOk("DXSetVideoPara", DxMediaApi.DXSetVideoPara(DeviceHandler, (int)DxMediaApi.VideoStandard.PAL, 2, defSize.Width, defSize.Height, defFrameRate));
            //EnsureApiReturnOk("DXEnableDeinterlace", DxMediaApi.DXEnableDeinterlace(DeviceHandler, 2));

        }

        public bool IsUsing() => deviceUsing;

        public static void EnsureApiReturnOk(string pname, int errorCode)
        {
            if (errorCode != 0)
            {
                throw new DetectorException($"Fail to do {pname} with error code {errorCode}");
            }
        }

        public void ConfigureCurrent(int? rate, Size? size = null)
        {
            if (IsUsing())
            {
                throw new Exception("device is using, please wait");
            }

            var s = size ?? defSize;
            EnsureApiReturnOk("DXSetVideoPara", DxMediaApi.DXSetVideoPara(DeviceHandler, (int)DxMediaApi.VideoStandard.PAL, 2, s.Width,s.Height, rate ?? defFrameRate));
        }

        public void RunDevice()
        {
            if (IsUsing())
            {
                throw new Exception("device is using, please wait");
            }

            lock (locker)
            {
                deviceUsing = true;
            }

            EnsureApiReturnOk("DXDeviceRun", DxMediaApi.DXDeviceRun(DeviceHandler));
        }

        public void StopDevice()
        {
            lock (locker)
            {
                deviceUsing = false;
            }
            EnsureApiReturnOk("DXDeviceStop", DxMediaApi.DXDeviceStop(DeviceHandler));
        }
    }
}
