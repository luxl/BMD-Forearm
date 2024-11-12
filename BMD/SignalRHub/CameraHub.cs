using System.Threading.Channels;
using Microsoft.AspNetCore.SignalR;

namespace BMD.SignalRHub;

public class CameraHub(ChannelReader<byte[]> channelReader): Hub
{
    public  IAsyncEnumerable<byte[]> StreamImages(CancellationToken token)
    {
        return channelReader.ReadAllAsync(token);
    }
}