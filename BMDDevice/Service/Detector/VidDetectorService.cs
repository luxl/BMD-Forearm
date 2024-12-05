using BMD.Forearm.Tube;
using DxMediaApiModule;

//using System.Drawing;
using System.Runtime.InteropServices;
using System.Text.Json;

namespace BMDDevice.Service.Detector
{
    public class VidDetectorService(ITubePortControl<TubePayload> tubePortControl, DetectorControl detectorControl) : IDetector<VidDetectorInit, VidDetectorReturn>
    {
        private readonly int cardN = 0;
        private readonly int width = 768;
        private readonly int height = 576;
        private static DxMediaApi.TfnRawVideoCallback AliveVideoCallback;

        private static List<byte[]> imgs = [];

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

        private void VideoCall(
            nint buffer,
            int colorSpaceValue,
            int width,
            int height,
            int bytesWidthValue,
            nint context,
            Action<byte[]> dataHander)
        {
            Console.WriteLine($"start VideoCall");

            var buffSize = width * height * 2;

            Console.WriteLine($"gray buff alloc");
            nint grayBuf = Marshal.AllocHGlobal(buffSize);

            Console.WriteLine($"convResult");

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

            Console.WriteLine($"copy");
            Marshal.Copy(grayBuf, pData, 0, pData.Length);
            Console.WriteLine($"dataHander");
            dataHander(pData);

            Marshal.FreeHGlobal(grayBuf);
        }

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

                Console.WriteLine(MessageStr($"Detected low  {data.Length} bytes"));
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
                await Task.Delay(TimeSpan.FromMilliseconds(50));
                tubePortControl.Start(initParam.TubePayload);
                await Task.Delay(TimeSpan.FromMilliseconds(50));
            }

            // attention! 因为好像会延迟，所以这里要等一下
            await Task.Delay(TimeSpan.FromSeconds(3));

            Console.WriteLine("EnergyCall");
            AliveVideoCallback = new DxMediaApi.TfnRawVideoCallback(EnergyCall);
            DetectorControl.EnsureApiReturnOk("DXStartRawVideoCallback", DxMediaApi.DXStartRawVideoCallback(detectorControl.DeviceHandler, AliveVideoCallback, cardN));

            await Task.Delay(initParam.TubePayload.EnergyLowExplosureTime + initParam.TubePayload.EnergySwitchTime +
                             initParam.TubePayload.EnergyHighExplosureTime + TimeSpan.FromSeconds(2));
            // Thread.Sleep(initParam.TubePayload.EnergyLowExplosureTime + initParam.TubePayload.EnergySwitchTime + initParam.TubePayload.EnergyHighExplosureTime + TimeSpan.FromSeconds(2));

            Console.WriteLine("done");
            DetectorControl.EnsureApiReturnOk("DXStartRawVideoCallback", DxMediaApi.DXStartRawVideoCallback(detectorControl.DeviceHandler, null, cardN));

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
            Console.WriteLine("StopDetect");
            detectorControl.StopDevice();
            tubePortControl.Stop();
            tubePortControl.ClosePort();
            imgs.Clear();
        }
    }
}
