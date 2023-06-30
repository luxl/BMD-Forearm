using DataModel;

namespace BMD.Controllers.Scan
{
    public record HttpScanImageResult
    {
        public required Guid Id { get; init; }
        public required string Name { get; init; } = null!;
        public required string ScanType { get; init; } = null!;
        public HttpScanResult? Result { get; init; }
    }

    public record HttpScanResult
    {
        public required Guid RawDataBlobId { get; init; }
        public required Guid Image3DId { get; init; }
    }

    public record HttpScan
    {
        public required Guid Id { get; init; }
        public required string Name { get; init; } = null!;
        public string? Description { get; init; }
        public required string ScanType { get; init; } = null!;
        public required double ScanLengthMm { get; init; }
        public required double ScanWidthMm { get; init; }
        public ScanSchema.ScanMode? ScanMode { get; init; }
        //public required Guid? FinalScanModeId { get; init; }
        //public ScanSchema.ScanMode[]? ScanModes { get; init; }
        public HttpScanResult? Result { get; init; }
    }

    public static class Types
    {
        public static HttpScanResult ToHttpScanResult(this ScanSchema.ScanResult result) =>
            new HttpScanResult
            {
                RawDataBlobId = result.RawDataBlobId,
                Image3DId = result.Image3DId,
            };

        public static HttpScan ToHttpScan(this ScanSchema.Scan scan, ScanSchema.ScanMode? mode, ScanSchema.ScanResult? sr) => //, ScanSchema.ScanMode[] sm) =>
            new HttpScan
            {
                Id = scan.Id,
                Name = scan.Name,
                Description = scan.Description,
                ScanType = scan.ScanType,
                ScanLengthMm = scan.ScanLengthMm,
                ScanWidthMm = scan.ScanWidthMm,
                ScanMode = mode,
               // ScanModes = sm,
                Result = sr?.ToHttpScanResult()
            };
/*        public static ScanSchema.Scan ToScan(this HttpScan scan) =>
            new ScanSchema.Scan
            {
                Id = scan.Id,
                Name = scan.Name,
                Description = scan.Description,
                ScanType = scan.ScanType,
                ScanLengthMm = scan.ScanLengthMm,
                ScanWidthMm = scan.ScanWidthMm,
                FinalScanModeId = scan.ScanMode?.Id,
            };*/
    }
}
