namespace BMDDevice.Service.Detector;

public class DetectorV2Service: IDetector<VidDetectorInit, VidDetectorReturn>
{
    public async Task<VidDetectorReturn> DoDetect(VidDetectorInit payload)
    {
        throw new NotImplementedException();
    }

    public async Task<VidDetectorReturn> StartDetect(VidDetectorInit payload)
    {
        throw new NotImplementedException();
    }

    public void StopDetect()
    {
        throw new NotImplementedException();
    }
}