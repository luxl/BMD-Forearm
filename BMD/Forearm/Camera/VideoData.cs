using BMD.SignalRHub;

namespace BMD.Forearm.Camera
{
    [SignalRSubject("camera")]
    public record VideoData
    {
        public required DateTimeOffset Time { get; init; }
        public required byte[] Data { get; init; }
    }

}
