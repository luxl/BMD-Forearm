using AForge.Video;
using AForge.Video.DirectShow;
using System.Drawing;
using System.Drawing.Imaging;
using System.Text.Json;
using BMD.Forearm.Tube;

using BMD.Forearm.Camera;
namespace BMDDevice.Service.Detector;

//使用AForge？标准接口即可
public class DetectorV2Service : IDetector<VidDetectorInit, VidDetectorReturn>
{
    private readonly ITubePortControl<TubePayload> _tubePortControl;
    private AdvancedVideoCaptureDevice? _videoCaptureDevice;
    // 存储捕获到的图像数据的列表
    private readonly List<byte[]> _capturedImages = new();
    // 当前帧索引计数器，用于跟踪已捕获的帧数量
    private int _frameIndex = 0;
    private string _rawDataFolder;
    private ILogger<DetectorV2Service> _logger;


    //初始化探测器
    public DetectorV2Service(ITubePortControl<TubePayload> tubePortControl, IConfiguration config, ILogger<DetectorV2Service> logger)
    {
        _tubePortControl = tubePortControl;
        _logger = logger;
        _rawDataFolder = config.GetValue<string>("RawDataFolder")!;
        Console.WriteLine(_rawDataFolder);
    }

    //执行任务，初始化参数
    public async Task<VidDetectorReturn> DoDetect(VidDetectorInit payload)
    {


        try
        {
            return await StartDetect(payload);
        }
        catch (Exception e)
        {
            _logger.LogError(e, $"do detect failed: {e.Message}");
            throw;
        }
        finally
        {
            StopDetect();
        }
        // throw new NotImplementedException();

    }

    //开启设备
    //配置设备 -> 启动球管 -> 捕获图像 -> 处理数据 -> 返回结果
    public async Task<VidDetectorReturn> StartDetect(VidDetectorInit payload)

    {
        var devices = new FilterInfoCollection(FilterCategory.VideoInputDevice);
        if (devices.Count == 0)
        {
            throw new Exception("Detector not found");
        }

        FilterInfo[] deviceArray = new FilterInfo[devices.Count];
        for (int i = 0; i < devices.Count; i++)
        {
            deviceArray[i] = devices[i];
        }

        var device = deviceArray.FirstOrDefault(d => d.MonikerString.Contains("vid_27c2&pid_0530"), null);  // todo
        if (device is null)
        {
            throw new Exception("no available device");
        }

        _videoCaptureDevice = new AdvancedVideoCaptureDevice(device.MonikerString);
        _videoCaptureDevice.NewFrame += OnNewFrame;//参考

        // 创建数据存储目录
        var dateTime = DateTimeOffset.Now;
        var dir = Directory.CreateDirectory($"{_rawDataFolder}\\{payload.ScanId}\\{dateTime:yyyyMMddHHmmss}");
        var detectConfigJson = JsonSerializer.Serialize(payload);
        await File.WriteAllTextAsync(Path.Combine(dir.FullName, "config.json"), detectConfigJson);

        // 球管控制
        // var isEnableTube = payload.IsEnableTube ?? true;
        // if (isEnableTube)
        // {
        //     _tubePortControl.OpenPort();
        //     _tubePortControl.Start(payload.TubePayload);
        // }

        foreach (var ss in _videoCaptureDevice.VideoCapabilities)
        {
            Console.WriteLine($"resolution: {ss.FrameSize.Width}*{ss.FrameSize.Height}");
        }

        var wantedResolution =
            _videoCaptureDevice.VideoCapabilities.First(v => v.FrameSize.Width >= 600 && v.FrameSize.Width <= 700);
        _videoCaptureDevice.VideoResolution = wantedResolution;
        

        // 设置相机参数
        _videoCaptureDevice.SetCameraProcAmp(VideoProcAmpProperty.Brightness, 128, VideoProcAmpFlags.Manual); // 亮度 0-255
        _videoCaptureDevice.SetCameraProcAmp(VideoProcAmpProperty.Contrast, 100, VideoProcAmpFlags.Manual);   // 对比度 0-255
        var x = 1.0 / (payload.FrameRate ?? 20);
        _videoCaptureDevice.SetCameraProperty(CameraControlProperty.Exposure, (int)Math.Log2(x), CameraControlFlags.Manual);        // 曝光

        // 清空数据并开始捕获
        _capturedImages.Clear();
        _frameIndex = 0;
        _videoCaptureDevice.Start();

        // 等待曝光完成
        var totalWaitTime = payload.TubePayload.EnergyLowExplosureTime +
                           payload.TubePayload.EnergySwitchTime +
                           payload.TubePayload.EnergyHighExplosureTime +
                           TimeSpan.FromSeconds(2);
        await Task.Delay(totalWaitTime);

        // 停止捕获
        _videoCaptureDevice.SignalToStop();
        _videoCaptureDevice.WaitForStop();

        // 保存感兴趣的帧
        for (int i = 0; i < _capturedImages.Count; i++)
        {
            if (payload.InterestedFrameNumber.Contains(i))
            {
                var savePath = Path.Combine(dir.FullName, $"{i}.data");
                await File.WriteAllBytesAsync(savePath, _capturedImages[i]);
            }
        }
        Console.WriteLine($"captured images count: {_capturedImages.Count}");

        // 返回结果
        int width = 0, height = 0;
        if (_capturedImages.Count > 0)
        {
            using var ms = new MemoryStream(_capturedImages[0]);
            using var bitmap = new Bitmap(ms);
            width = bitmap.Width;
            height = bitmap.Height;
        }

        return new VidDetectorReturn
        {
            FrameRate = payload.FrameRate ?? DetectorControl.defFrameRate,
            TubePayload = payload.TubePayload,
            Image = new Image
            {
                Shape = new ImageShape { X = width, Y = height, Z = _capturedImages.Count },
                PixelSize = new ImagePixelSize { X = 1, Y = 1, Z = 1 },
                Affine = Tool.ZeroAffine with { M11 = width, M22 = height, M33 = 1, M44 = 1 },
                DataType = "<u1",
                Data = [.. _capturedImages]
            }
        };
    }

    //关闭设备
    public void StopDetect()

    {
        if (_videoCaptureDevice is null)
        {
            return;
        }

        if (_videoCaptureDevice.IsRunning)
        {
            _videoCaptureDevice.SignalToStop();
            _videoCaptureDevice.WaitForStop();
        }
        _tubePortControl.Stop();
        _tubePortControl.ClosePort();
        _capturedImages.Clear();

    }


    private void OnNewFrame(object sender, NewFrameEventArgs eventArgs)
    {
        // 每当摄像头捕获新帧时，转换为字节数组并存储
        using var bitmap = (Bitmap)eventArgs.Frame.Clone();
        using var ms = new MemoryStream();
        bitmap.Save(ms, System.Drawing.Imaging.ImageFormat.Bmp);
        _capturedImages.Add(ms.ToArray());
        _frameIndex++;
    }
}



//大致任务完成三个函数实现功能
//原本调用DxMediaApi，现在改用AForge标准接口,0DetectorControl这个不需要了,是否需要重新构造
//长宽参数在Bitmap中

//打开球管，开始采集，等待曝光结束停止采集，保存采集数据
// 设置亮度（范围0-255）
// 设置对比度（范围0-255）
// 设置曝光（单位：log base 2秒，-7对应1/128秒）
// 原来只有设置曝光


