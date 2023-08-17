using Microsoft.AspNetCore.SignalR;
using SharpCompress;

namespace BMD.SignalRHub;

public interface INotifyEvent
{
    public Task Notify<T>(T e);
}

public class ServerEventsHub: Hub
{
    public override Task OnConnectedAsync()
    {
        Console.WriteLine("event hub connected");
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        Console.WriteLine("event hub disconnected");
        return base.OnDisconnectedAsync(exception);
    }
}

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Struct | AttributeTargets.Interface)]
public class SignalRSubjectAttribute : Attribute
{
    public string Subject { get; }

    public SignalRSubjectAttribute(string subject)
    {
        Subject = subject;
    }
}

public class EventNotificator: INotifyEvent
{
    private readonly IHubContext<ServerEventsHub> _hubContext;

    public EventNotificator(IHubContext<ServerEventsHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public async Task Notify<T>(T e)
    {
        var attr = Attribute.GetCustomAttributes(typeof(T)).SingleOrDefault(t => t is SignalRSubjectAttribute);
        var subject = attr switch
        {
            SignalRSubjectAttribute a => a.Subject,
            _ => throw new ArgumentException("Missing SignalRSubjectAttribute")
        };

        await _hubContext.Clients.All.SendAsync(subject, e);
    }
}