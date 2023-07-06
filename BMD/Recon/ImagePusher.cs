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
            Console.WriteLine($"high image length: {img.HighEnergyImage.ImageData.Length}, low image length: {img.LowEnergyImage.ImageData.Length}");
            await _notificator.Notify(img);
        }
        Console.WriteLine("image pusher init");

        _reconService.AccumulatedBmdImageStream().Subscribe( OnImage);
    }
}