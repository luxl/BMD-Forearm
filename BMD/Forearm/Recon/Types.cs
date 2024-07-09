using BMD.Forearm.Scan;
using FSharpPlus.Control;

namespace BMD.Forearm.Recon
{
    public class ReconAlgResultBoneThreshold
    {
        public required double Vmin { get; set; }
        public required double Vmax { get; set; }
    }

    public class ReconAlgResultImageMeta
    {
        public required Guid ScanId {  get; set; }
        public required ReconAlgImageMetaParam Meta { get; set; }
        public required ReconAlgResultBoneThreshold BoneImg { get; set; }
        public required ReconAlgResultBoneThreshold LowImg { get; set; }
        public required ReconAlgResultBoneThreshold HighImg { get; set; }
        public required ReconAlgResultBoneThreshold TissueImg { get; set; }
    }

    public class ReconAlgImageMetaParam
    {
        public required string DataType { get; set; }
        public required ImageShape Shape { get; set; }
        public required ImagePixelSize PixelSize { get; set; }
    }

    public class FlatFieldMeta
    {
        public required string DataType { get; set; }
        public required ImageShape Shape { get; set; }
    }
    
    public class FlatFieldInfo
    {
        public string? DarkImg { get; init; }
        public string? LightLowImg { get; init; }
        public string? LightHighImg { get; init; }
        public required FlatFieldMeta Meta { get; init; }
    }

    public class ReconAlgImageParam
    {
        public required int FrameRate { get; set; }
        public required string[] ImageDataPaths { get; set; }
        public required ReconAlgImageMetaParam Meta { get; set; }
        public required FlatFieldInfo FlatField { get; set; }
        public required TubePayload TubePayload { get; set; }
    }

    public class ReconAlgDataPath
    {
        public required string DataPath { get; set; }
    }

    public class ReconAlgResultParam 
    {
        public required string MetaPath { get; set; }
        public required string LowAvgImgPath { get; set; }
        public required string HighAvgImgPath { get; set; }
        public required string ImageBMDPath { get; set; }
        public required string ImageTissuePath { get; set; }

    }

    public class ReconAlgParam
    {
        public required Guid ScanId { get; set; }
        public required string PatientName { get; init; }
        public required string ScanType { get; set; }
        public required ReconAlgImageParam Input { get; set; }
        public required ReconAlgResultParam Result { get; set; }
    }
}
