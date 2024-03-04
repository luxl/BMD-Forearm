namespace BMDDevice.Service.Camera
{
    public record VideoData
    {
        public required DateTimeOffset Time { get; init; }
        public required byte[] Data { get; init; }
    }

}
