using BMD.Recon;
using Microsoft.AspNetCore.SignalR;

namespace BMD.SignalRHub;

public interface IPushImage
{
    public Task PushImage(BmdAndCompositionImage image);
}

public class BmdImageHub: Hub
{
    
}

public class BmdImageNotificator: IPushImage
{
    private readonly IHubContext<BmdImageHub> _hubContext;

    public BmdImageNotificator(IHubContext<BmdImageHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public async Task PushImage(BmdAndCompositionImage image)
    {
        var attr = Attribute.GetCustomAttributes(typeof(ReconImage)).SingleOrDefault(t => t is SignalRSubjectAttribute);
        var subject = attr switch
        {
            SignalRSubjectAttribute a => a.Subject,
            _ => throw new ArgumentException("Missing SignalRSubjectAttribute")
        };
        await _hubContext.Clients.All.SendAsync(subject, image);
    }
}

