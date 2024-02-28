using BMD.Forearm.Scan;
using FSharpPlus.Control;

namespace BMD.Forearm.Recon
{

    public class ReconAlgImageMetaParam
    {
        public required string DataType { get; set; }
        public required ImageShape Shape { get; set; }
        public required ImagePixelSize PixelSize { get; set; }
    }

    public class ReconAlgImageParam
    {
        public required int FrameRate { get; set; }
        public required string[] ImageDataPaths { get; set; }
        public required ReconAlgImageMetaParam Meta { get; set; }
        public required TubePayload TubePayload { get; set; }
    }

    public class ReconAlgDataPath
    {
        public required string DataPath { get; set; }
    }

    public class ReconAlgResultParam 
    {
        public required string MetaPath { get; set; }
        public required ReconAlgDataPath ImageBMD { get; set; }
        //public required ReconAlgDataPath ImageTSU { get; set; }
    }

    public class ReconAlgParam
    {
        public required Guid ScanId { get; set; }
        public required string ScanType { get; set; }
        public required ReconAlgImageParam Input { get; set; }
        public required ReconAlgResultParam Result { get; set; }
    }
}
