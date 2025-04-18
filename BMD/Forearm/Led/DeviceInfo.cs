namespace BMD.Forearm.Led;

public record DeviceInfo
{
    public required ushort LightLevel { get; init; }
    public required ushort DeviceAddr { get; init; }
    public required ushort BaudRate { get; init; }
}