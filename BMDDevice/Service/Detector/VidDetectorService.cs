using BMD.Forearm.Tube;
using DxMediaApiModule;

//using System.Drawing;
using System.Runtime.InteropServices;
using System.Text.Json;

namespace BMDDevice.Service.Detector
{
    //原来DxMediaApi使用这个
    //接收 VidDetectorInit 参数（ScanId.....），返回 VidDetectorReturn 结果,tubePortControl: 控制设备的接口，比如高压开启、曝光等。detectorControl: 控制图像采集设备，如启动/停止视频流、设置参数等。
    public class VidDetectorService(ITubePortControl<TubePayload> tubePortControl, DetectorControl detectorControl) : IDetector<VidDetectorInit, VidDetectorReturn>
    {

        //字段定义部分
        private int index = 0;
        //采集卡编号为第0个
        private readonly int cardN = 0;
        private readonly int width = 768;
        private readonly int height = 576;
        //注册视频回调函数
        private static DxMediaApi.TfnRawVideoCallback AliveVideoCallback;
        private CancellationTokenSource _cancellationTokenSource = new();

        private static List<byte[]> imgs = [];


        //启动设备，执行 StartDetect，停止设备，返回处理结果
        public async Task<VidDetectorReturn> DoDetect(VidDetectorInit initParam)
        {
            Console.WriteLine("DoDetect");
            //detectorControl.ConfigureCurrent(initParam.FrameRate);
            detectorControl.RunDevice();

            Console.WriteLine("StartDetect");

            try
            {
                Console.WriteLine("StartDetect");
                var ret = await StartDetect(initParam);
                return ret;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"err {ex.Message}");
                throw;
            }
            finally
            {
                StopDetect();
                Console.WriteLine($"device stopped");
            }
        }

        //处理原始图像（不清楚要不要
        private void VideoCall(
            nint buffer,
            int colorSpaceValue,
            int width,
            int height,
            int bytesWidthValue,
            nint context,
            Action<byte[]> dataHander)
        {
            // Console.WriteLine($"start VideoCall");

            var buffSize = width * height * 2;

            // Console.WriteLine($"gray buff alloc");
            nint grayBuf = Marshal.AllocHGlobal(buffSize);

            // Console.WriteLine($"convResult");

            var convResult = DxMediaApi.DXYuy2Gray(
                buffer,
                grayBuf,
                width * 2,
                width,
                height);

            if (convResult != 0)
            {
                Console.WriteLine($"VideoCallback Error : {convResult}");
            }

            byte[] pData = new byte[width * height * 2];

            // Console.WriteLine($"copy");
            Marshal.Copy(grayBuf, pData, 0, pData.Length);
            // Console.WriteLine($"dataHander");
            dataHander(pData);

            Marshal.FreeHGlobal(grayBuf);
        }
        //回调函数
        private void EnergyCall(
            nint buffer,
            int colorSpaceValue,
            int width,
            int height,
            int bytesWidthValue,
            nint context)
            => VideoCall(buffer, colorSpaceValue, width, height, bytesWidthValue, context, data =>
            {
                Console.WriteLine(MessageStr(null));

                index++;
                Console.WriteLine($"index {index}, Detected low  {data.Length} bytes");
                imgs.Add(data);

                Console.WriteLine(MessageStr(null));
            });

        private static string MessageStr(string? msg)
        {
            var msgLineLength = 36;

            if (msg == null)
            {
                return $"-<{new string('*', msgLineLength - 4)}>-";
            }

            var lef = msgLineLength - msg.Length - 8;
            var replacers = new string('=', lef / 2);
            return $"-<*{replacers} {msg} {replacers}*>-";
        }

        public async Task<VidDetectorReturn> StartDetect(VidDetectorInit initParam)
        {
            Console.WriteLine("\n\n");
            //Thread.Sleep(TimeSpan.FromSeconds(10));

            // 默认曝光
            var isEnableTube = initParam.IsEnableTube ?? true;

            Console.WriteLine("OpenPort");

            var dateTime = DateTimeOffset.Now;
            var dir = Directory.CreateDirectory($"C:\\ProgramData\\Innoray\\BMD\\rawdata\\{initParam.ScanId}\\{dateTime:yyyyMMddHHmmss}");
            var detectConfigJson = JsonSerializer.Serialize(initParam);
            await File.WriteAllTextAsync(Path.Combine(dir.FullName, "config.json"), detectConfigJson);

            if (isEnableTube)
            {
                tubePortControl.OpenPort();
                tubePortControl.Start(initParam.TubePayload);
            }

            // attention! 因为好像会延迟，所以这里要等一下
            // await Task.Delay(TimeSpan.FromMilliseconds(800));

            // stop previous callback
            DetectorControl.EnsureApiReturnOk("DXStopRawVideoCallback", DxMediaApi.DXStopRawVideoCallback(detectorControl.DeviceHandler));
            imgs.Clear();
            index = 0;

            Console.WriteLine($"EnergyCall at {DateTime.Now}");
            AliveVideoCallback = new DxMediaApi.TfnRawVideoCallback(EnergyCall);
            DetectorControl.EnsureApiReturnOk("DXStartRawVideoCallback", DxMediaApi.DXStartRawVideoCallback(detectorControl.DeviceHandler, AliveVideoCallback, cardN));

            if (_cancellationTokenSource.Token.IsCancellationRequested)
            {
                _cancellationTokenSource = new CancellationTokenSource();
            }

            await Task.Delay(initParam.TubePayload.EnergyLowExplosureTime + initParam.TubePayload.EnergySwitchTime +
                             initParam.TubePayload.EnergyHighExplosureTime + TimeSpan.FromSeconds(2), _cancellationTokenSource.Token);
            // Thread.Sleep(initParam.TubePayload.EnergyLowExplosureTime + initParam.TubePayload.EnergySwitchTime + initParam.TubePayload.EnergyHighExplosureTime + TimeSpan.FromSeconds(2));

            Console.WriteLine($"done at {DateTime.Now}");
            DetectorControl.EnsureApiReturnOk("DXStopRawVideoCallback", DxMediaApi.DXStopRawVideoCallback(detectorControl.DeviceHandler));
            // DetectorControl.EnsureApiReturnOk("DXStartRawVideoCallback", DxMediaApi.DXStartRawVideoCallback(detectorControl.DeviceHandler, null, cardN));

            // need rem
            for (int i = 0; i < imgs.Count; i++)
            {
                if (!initParam.InterestedFrameNumber.Contains(i)) continue;
                var savePath = Path.Combine(dir.FullName, $"{i}.data");
                await File.WriteAllBytesAsync(savePath, imgs[i]);
            }

            var res = new VidDetectorReturn
            {
                FrameRate = initParam.FrameRate ?? DetectorControl.defFrameRate,
                TubePayload = initParam.TubePayload,
                Image = new Image
                {
                    Shape = new ImageShape
                    {
                        X = width,
                        Y = height,
                        Z = imgs.Count
                    },
                    PixelSize = new ImagePixelSize
                    {
                        X = 1,
                        Y = 1,
                        Z = 1
                    },
                    Affine = Tool.ZeroAffine with
                    {
                        M11 = width,
                        M22 = height,
                        M33 = 1,
                        M44 = 1
                    },
                    DataType = "<u1",
                    Data = [.. imgs]
                }
            };

            imgs.Clear();

            return res;
        }

        public void StopDetect()
        {
            Console.WriteLine("Get StopDetect request");
            _cancellationTokenSource.Cancel();
            detectorControl.StopDevice();
            tubePortControl.Stop();
            tubePortControl.ClosePort();
            imgs.Clear();
        }
    }
}
