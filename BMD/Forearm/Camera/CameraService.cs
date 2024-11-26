using System.Drawing;
using System.Drawing.Imaging;
using System.Linq.Dynamic.Core;
using System.Threading.Channels;
using AForge.Video.DirectShow;
using SharpCompress;

namespace BMD.Forearm.Camera;

public class CameraService(ChannelWriter<byte[]> channelWriter, ILogger<CameraService> logger) : ICamera
{
    private AdvancedVideoCaptureDevice? _videoCaptureDevice = null;
    private MemoryStream _rawImgStream = new();

    public async Task Run(CancellationToken token)
    {
        // 仅支持Windows系统
        if (!OperatingSystem.IsWindows())
        {
            await Task.Delay(TimeSpan.FromHours(24), token);
            return;
        }
        while (!token.IsCancellationRequested)
        {
            if (_videoCaptureDevice is null)
            {
                logger.LogInformation("camera is null, try to find one");
                var devices = new FilterInfoCollection(FilterCategory.VideoInputDevice);
                if (devices.Count == 0)
                {
                    await Task.Delay(TimeSpan.FromSeconds(1), token);
                    continue;
                }

                FilterInfo[] deviceArray = new FilterInfo[devices.Count];
                for (int i = 0; i < devices.Count; i++)
                {
                    deviceArray[i] = devices[i];
                }

                var device = deviceArray.FirstOrDefault(d => d.MonikerString.Contains("usb"), null);
                if (device is null)
                {
                    logger.LogInformation("no usb camera found");
                    await Task.Delay(TimeSpan.FromSeconds(1), token);
                    continue;
                }
                logger.LogInformation("use camera: {DeviceName}, moniker: {Moniker}", device.Name, device.MonikerString);
                
                _videoCaptureDevice = new AdvancedVideoCaptureDevice(device.MonikerString);
                _videoCaptureDevice.NewFrame += CaptureDevice_NewFrame;
            }
            else
            {
                await Task.Delay(TimeSpan.FromSeconds(3), token);
            }
        }

        if (_videoCaptureDevice is { IsRunning: true })
        {
            _videoCaptureDevice?.SignalToStop();
            _videoCaptureDevice?.WaitForStop();
        }

    }

    public CameraSetting GetCameraSetting()
    {
        var setting = new CameraSetting
        {
            Brightness = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Contrast = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Hue = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Saturation = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Sharpness = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Gamma = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            WhiteBalance = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            BacklightCompensation = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Gain = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Exposure = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Iris = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Focus = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            },
            Zoom = new SingleItemSetting
            {
                IsEnabled = false,
                Value = 0,
                Flag = 0,
                Range = null
            }
        };
        if (_videoCaptureDevice is null)
        {
            throw new Exception("No video device found");
        }
        // 获取VideoProcAmpProperty中所有的属性值
        var hasBrightness = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.Brightness, out var brightness,
            out var brightnessFlag);
        if (hasBrightness)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.Brightness);
            setting.Brightness = new SingleItemSetting
            {
                IsEnabled = true,
                Value = brightness,
                Flag = (int)brightnessFlag,
                Range = range
            };
        }
        
        var hasContrast = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.Contrast, out var contrast,
            out var contrastFlag);
        if (hasContrast)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.Contrast);
            setting.Contrast = new SingleItemSetting
            {
                IsEnabled = true,
                Value = contrast,
                Flag = (int)contrastFlag,
                Range = range
            };
        }
        var hasHue = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.Hue, out var hue,
            out var hueFlag);
        if (hasHue)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.Hue);
            setting.Hue = new SingleItemSetting
            {
                IsEnabled = true,
                Value = hue,
                Flag = (int)hueFlag,
                Range = range
            };
        }
        var hasSaturation = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.Saturation, out var saturation,
            out var saturationFlag);
        if (hasSaturation)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.Saturation);
            setting.Saturation = new SingleItemSetting
            {
                IsEnabled = true,
                Value = saturation,
                Flag = (int)saturationFlag,
                Range = range
            };
        }
        var hasSharpness = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.Sharpness, out var sharpness,
            out var sharpnessFlag);
        if (hasSharpness)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.Sharpness);
            setting.Sharpness = new SingleItemSetting
            {
                IsEnabled = true,
                Value = sharpness,
                Flag = (int)sharpnessFlag,
                Range = range
            };
        }
        var hasGamma = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.Gamma, out var gamma,
            out var gammaFlag);
        if (hasGamma)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.Gamma);
            setting.Gamma = new SingleItemSetting
            {
                IsEnabled = true,
                Value = gamma,
                Flag = (int)gammaFlag,
                Range = range
            };
        }
        var hasWhiteBalance = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.WhiteBalance, out var whiteBalance,
            out var whiteBalanceFlag);
        if (hasWhiteBalance)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.WhiteBalance);
            setting.WhiteBalance = new SingleItemSetting
            {
                IsEnabled = true,
                Value = whiteBalance,
                Flag = (int)whiteBalanceFlag,
                Range = range
            };
        }
        
        var hasBacklightCompensation = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.BacklightCompensation, out var backlightCompensation,
            out var backlightCompensationFlag);
        if (hasBacklightCompensation)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.BacklightCompensation);
            setting.BacklightCompensation = new SingleItemSetting
            {
                IsEnabled = true,
                Value = backlightCompensation,
                Flag = (int)backlightCompensationFlag,
                Range = range
            };
        }
        
        var hasGain = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.Gain, out var gain,
            out var gainFlag);
        if (hasGain)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.Gain);

            setting.Gain = new SingleItemSetting
            {
                IsEnabled = true,
                Value = gain,
                Flag = (int)gainFlag,
                Range = range
            };
        }
        var hasZoom = _videoCaptureDevice.GetCameraProcAmp(VideoProcAmpProperty.Zoom, out var zoom,
            out var zoomFlag);
        if (hasZoom)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.Zoom);
            setting.Zoom = new SingleItemSetting
            {
                IsEnabled = true,
                Value = zoom,
                Flag = (int)zoomFlag,
                Range = range
            };
        }
        var hasFocus = _videoCaptureDevice.GetCameraProperty(CameraControlProperty.Focus, out var focus,
            out var focusFlag);
        if (hasFocus)
        {
            var range = GetSinglePropertyRange(VideoProcAmpProperty.Focus);
            setting.Focus = new SingleItemSetting
            {
                IsEnabled = true,
                Value = focus,
                Flag = (int)focusFlag,
                Range = range
            };
        }
        return setting;
    }

    public void SetCameraProperty(CameraSetting setting)
    {
        _videoCaptureDevice?.SetCameraProcAmp(VideoProcAmpProperty.Brightness, setting.Brightness.Value,
            VideoProcAmpFlags.Manual);
        // _videoCaptureDevice?.SetCameraProcAmp(VideoProcAmpProperty.Contrast, setting.Contrast,
        //     CameraControlFlags.Manual);
        // _videoCaptureDevice?.SetCameraProcAmp(VideoProcAmpProperty.Hue, setting.Hue,
        //     CameraControlFlags.Manual);
        // _videoCaptureDevice?.SetCameraProcAmp(VideoProcAmpProperty.Saturation, setting.Saturation,
        //     CameraControlFlags.Manual);
        // _videoCaptureDevice?.SetCameraProcAmp(VideoProcAmpProperty.Sharpness, setting.Sharpness,
        //     CameraControlFlags.Manual);
        // _videoCaptureDevice?.SetCameraProcAmp(VideoProcAmpProperty.WhiteBalance, setting.WhiteBalance,
        //     CameraControlFlags.Manual);
        // _videoCaptureDevice?.SetCameraProcAmp(VideoProcAmpProperty.Gain, setting.Gain,
        //     CameraControlFlags.Manual);
        // _videoCaptureDevice?.SetCameraProperty(CameraControlProperty.Exposure, setting.Exposure,
        //     CameraControlFlags.Manual);
        // _videoCaptureDevice?.SetCameraProperty(CameraControlProperty.Iris, setting.Iris,
        //     CameraControlFlags.Manual);
        // _videoCaptureDevice?.SetCameraProperty(CameraControlProperty.Focus, setting.Focus,
        //     CameraControlFlags.Manual);
    }
    
    public bool SetSingleCameraProperty(VideoProcAmpProperty property, int value, VideoProcAmpFlags flag)
    {
        return _videoCaptureDevice?.SetCameraProcAmp(property, value, flag) ?? false;
    }
    
    public CameraPropertyRange? GetSinglePropertyRange(VideoProcAmpProperty property)
    {
        if (_videoCaptureDevice is null)
        {
            throw new Exception("Camera not found");
        }
        var hasRange = _videoCaptureDevice.GetPropertyRangeAmp(property, out var min, out var max, out var step, out var defaultValue, out var flags);
        if (hasRange)
        {
            return new CameraPropertyRange
            {
                Min = min,
                Max = max,
                Step = step,
                Default = defaultValue,
                Flag = (int)flags
            };
        }
        return null;
    }
    
    public void OpenCamera()
    {
        try
        {
            logger.LogInformation("open camera");
            var devices = new FilterInfoCollection(FilterCategory.VideoInputDevice);
            if (devices.Count == 0)
            {
                _videoCaptureDevice = null;
                throw new Exception("No video device found");
            }
            
            FilterInfo[] deviceArray = new FilterInfo[devices.Count];
            for (int i = 0; i < devices.Count; i++)
            {
                deviceArray[i] = devices[i];
            }

            if (deviceArray.First(s => s.MonikerString.Contains("usb")).MonikerString != _videoCaptureDevice?.Source)
            {
                _videoCaptureDevice = null;
                throw new Exception("Device changed");
            }
            _videoCaptureDevice?.Start();
        }
        catch (Exception e)
        {
            logger.LogError(e, "open camera error: {EMessage}", e.Message);
            _videoCaptureDevice = null;
            throw;
        }
    }

    public void CloseCamera()
    {
        logger.LogInformation("close camera");
        _videoCaptureDevice?.SignalToStop();
        _videoCaptureDevice?.WaitForStop();
    }
    
    private void PushImage(Bitmap bb)
    {
        _rawImgStream.Seek(0, SeekOrigin.Begin);
        bb.Save(_rawImgStream, ImageFormat.Jpeg);
        _rawImgStream.Seek(0, SeekOrigin.Begin);
        var bytes = _rawImgStream.ToArray();
        channelWriter.TryWrite(bytes);
        bb.Dispose();
    }

    private void CaptureDevice_NewFrame(object sender, AForge.Video.NewFrameEventArgs eventArgs)
    {
        PushImage(eventArgs.Frame);
    }
}