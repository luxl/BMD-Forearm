using BMD.SignalRHub;

namespace BMD.Recon;

public class ImagePusher
{
    private readonly IReconFlow _reconService;
    private readonly EventNotificator _notificator;

    public ImagePusher(IReconFlow reconService, EventNotificator notificator)
    {
        _reconService = reconService;
        _notificator = notificator;

        async void OnImage(DoubleEnergyImage img)
        {
            await _notificator.Notify(img);
        }

        _reconService.AccumulatedBmdImageStream().Subscribe( OnImage);
    }
}