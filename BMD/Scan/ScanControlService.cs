using BMD.DeviceControl;

namespace BMD.Scan;

public class ScanControlService
{
    private readonly FullBodyDeviceControl _deviceControl;

    public ScanControlService(FullBodyDeviceControl deviceControl)
    {
        _deviceControl = deviceControl;
        _deviceControl.ImageDataObservable.Subscribe(d => { Console.WriteLine("get image data");});
    }

    public void Mock()
    {
        
    }
}