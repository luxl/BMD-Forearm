using System.Reactive.Linq;
using BMDControlClient;
using Google.Protobuf.WellKnownTypes;
using Grpc.Core;

namespace BMD.DeviceControl;

public class DeviceControl
{
    private readonly Scanning.ScanningClient _scanningClient;

    public DeviceControl(Scanning.ScanningClient scanningClient)
    {
        _scanningClient = scanningClient;
        
    }

    public void ScanImageData()
    {
        var x = _scanningClient.ImageData(new Empty()).ResponseStream.ReadAllAsync();
        var t = x.ToObservable().Publish().RefCount();
    }
}