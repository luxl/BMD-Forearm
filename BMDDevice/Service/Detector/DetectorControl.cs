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
        public const int defFrameRate = 60;
        private bool deviceUsing = false;
        private readonly object locker = new ();
        public DetectorControl()
        {
            // EnsureApiReturnOk("DXInitialize", DxMediaApi.DXInitialize());
            // int errorCode = 0;

            // Console.WriteLine($"Open");

            // DeviceHandler = DxMediaApi.DXOpenDevice(cardN, ref errorCode);

            // Console.WriteLine($"handler is {DeviceHandler}");

            // if (errorCode != 0)
            // {
            //     throw new DetectorException($"Fail to open device with error code {errorCode}");
            // }
            // // 破SDK有bug，先固定死吧
            // EnsureApiReturnOk("DXSetVideoPara", DxMediaApi.DXSetVideoPara(DeviceHandler, (int)DxMediaApi.VideoStandard.PAL, 2, defSize.Width, defSize.Height, defFrameRate));
            // EnsureApiReturnOk("DXDeviceRun", DxMediaApi.DXDeviceRun(DeviceHandler));
        }

        public bool IsUsing() => deviceUsing;

        public static void EnsureApiReturnOk(string pname, int errorCode)
        {
            if (errorCode != 0)
            {
                var msg = $"Fail to do {pname} with error code {errorCode}";
                Console.WriteLine(msg);
                throw new DetectorException(msg);
            }
        }


        // 破SDK有bug，先固定死吧
/*        public void ConfigureCurrent(int? rate, Size? size = null)
        {
            if (IsUsing())
            {
                throw new Exception("device is using, please wait");
            }
            try
            {
                StopDevice();
            }
            catch (Exception e)
            {
                Console.WriteLine($"not stop able {e.Message}");
            }

            var s = size ?? defSize;
            EnsureApiReturnOk("DXDeviceStop", DxMediaApi.DXDeviceStop(DeviceHandler));
            EnsureApiReturnOk("DXSetVideoPara", DxMediaApi.DXSetVideoPara(DeviceHandler, (int)DxMediaApi.VideoStandard.PAL, 2, s.Width,s.Height, rate ?? defFrameRate));
            EnsureApiReturnOk("DXDeviceRun", DxMediaApi.DXDeviceRun(DeviceHandler));
        }*/

        public void RunDevice()
        {
            if (IsUsing())
            {
                throw new Exception("device is using, please wait");
            }


/*            lock (locker)
            {
                deviceUsing = true;
            }

            EnsureApiReturnOk("DXDeviceRun", DxMediaApi.DXDeviceRun(DeviceHandler));*/
        }

        public void StopDevice()
        {
            lock (locker)
            {
                deviceUsing = false;
            }
            EnsureApiReturnOk("DXStopRawVideoCallback", DxMediaApi.DXStopRawVideoCallback(DeviceHandler));            
            //EnsureApiReturnOk("DXDeviceStop", DxMediaApi.DXDeviceStop(DeviceHandler));
        }
    }
}
