using System.Drawing;
using System.Drawing.Imaging;
using System.Threading.Channels;
using AForge.Video.DirectShow;

namespace BMD.Forearm.Camera;

public class CameraService(ChannelWriter<byte[]> channelWriter, ILogger<CameraService> logger) : ICamera
{
    private VideoCaptureDevice? _videoCaptureDevice = null;
    private MemoryStream _rawImgStream = new();

    public async Task Run(CancellationToken token)
    {
        while (!token.IsCancellationRequested)
        {
            if (_videoCaptureDevice is null)
            {
                var devices = new FilterInfoCollection(FilterCategory.VideoInputDevice);
                if (devices.Count == 0)
                {
                    await Task.Delay(TimeSpan.FromSeconds(1), token);
                    continue;
                }
                var device = devices[0];
                
                _videoCaptureDevice = new VideoCaptureDevice(device.MonikerString);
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
    
    public void OpenCamera()
    {
        try
        {
            logger.LogInformation("open camera");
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