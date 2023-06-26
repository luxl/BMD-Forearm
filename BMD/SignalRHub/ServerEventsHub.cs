using Microsoft.AspNetCore.SignalR;

namespace BMD.SignalRHub;

public interface INotifyEvent
{
    public Task Notify<T>(T e);
}

public class ServerEventsHub: Hub
{
    public async Task SendEvent(string subject, IEnumerable<byte> payload)
    {
        await Clients.All.SendAsync(subject, payload);
    }
}

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Struct)]
public class SignalRSubjectAttribute : Attribute
{
    private string Subject;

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
        var atrs = Attribute.GetCustomAttributes(typeof(T)).Where(t => t is SignalRSubjectAttribute);

        throw new NotImplementedException();
    }
}