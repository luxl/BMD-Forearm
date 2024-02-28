using Microsoft.AspNetCore.SignalR;

namespace BMD.SignalRHub;

public interface IPushVideo
{
    public Task PushVideoAsync<T>(T data, CancellationToken cancellation = default);
}

public class BmdVideoHub : Hub
{

}

public class BmdVideoPusher : IPushVideo
{
    private readonly IHubContext<BmdVideoHub> _hubContext;

    public BmdVideoPusher(IHubContext<BmdVideoHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public async Task PushVideoAsync<T>(T data, CancellationToken cancellation = default)
    {
        var attr = Attribute.GetCustomAttributes(typeof(T)).SingleOrDefault(t => t is SignalRSubjectAttribute);
        var subject = attr switch
        {
            SignalRSubjectAttribute a => a.Subject,
            _ => throw new ArgumentException("Missing SignalRSubjectAttribute")
        };
        await _hubContext.Clients.All.SendAsync(subject, data, cancellation);
    }
}

