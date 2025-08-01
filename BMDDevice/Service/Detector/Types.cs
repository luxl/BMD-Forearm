using BMD.Forearm.Tube;

namespace BMDDevice.Service.Detector
{
    public record DetectorInit
    {
        public required TubePayload TubePayload { get; set; }
        /// <summary>
        /// 控制是否曝光，如果为null, 表示默认曝光
        /// </summary>
        public bool? IsEnableTube { get; set; }
        
    }
    public record VidDetectorInit : DetectorInit
    {
        public required Guid ScanId { get; set; }
        public int? FrameRate { get; set; }
        public required int[] InterestedFrameNumber { get; set; }
        
    }

    [MessagePack.MessagePackObject(true)]
    public record ImageAffine
    {
        public required float M11 { get; set; }
        public required float M12 { get; set; }
        public required float M13 { get; set; }
        public required float M14 { get; set; }
        public required float M21 { get; set; }
        public required float M22 { get; set; }
        public required float M23 { get; set; }
        public required float M24 { get; set; }
        public required float M31 { get; set; }
        public required float M32 { get; set; }
        public required float M33 { get; set; }
        public required float M34 { get; set; }
        public required float M41 { get; set; }
        public required float M42 { get; set; }
        public required float M43 { get; set; }
        public required float M44 { get; set; }
    }
    [MessagePack.MessagePackObject(true)]
    public record ImageShape
    {
        public required int X { get; set; }
        public required int Y { get; set; }
        public required int Z { get; set; }
    }
    [MessagePack.MessagePackObject(true)]
    public record ImagePixelSize
    {
        public required int X { get; set; }
        public required int Y { get; set; }
        public required int Z { get; set; }
    }

    [MessagePack.MessagePackObject(true)]
    public record Image
    {
        public required ImageShape Shape { get; set; }
        public required ImagePixelSize PixelSize { get; set; }
        public required ImageAffine Affine { get; set; }
        public required string DataType { get; set; }
        public required byte[][] Data { get; set; }
    }

    [MessagePack.MessagePackObject(true)]
    public record DetectorReturn
    {
        public required TubePayload TubePayload { get; set; }
        public required Image Image { get; set; }
        public List<string> SavedImagePaths { get; set; } 
    }

    [MessagePack.MessagePackObject(true)]
    public record VidDetectorReturn : DetectorReturn
    {
        public required int FrameRate { get; set; }
    }

    public static class Tool
    {
        public static readonly ImageAffine ZeroAffine = new ()
        {
            M11 = 0,
            M12 = 0,
            M13 = 0,
            M14 = 0,
            M21 = 0,
            M22 = 0,
            M23 = 0,
            M24 = 0,
            M31 = 0,
            M32 = 0,
            M33 = 0,
            M34 = 0,
            M41 = 0,
            M42 = 0,
            M43 = 0,
            M44 = 0
        };
    }
}
