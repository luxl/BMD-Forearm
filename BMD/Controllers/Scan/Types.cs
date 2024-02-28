using DataModel;

namespace BMD.Controllers.Scan
{
    public record HttpScanImageResult
    {
        public required Guid Id { get; init; }
        public required string Name { get; init; } = null!;
        public required string Type { get; init; } = null!;
        public HttpScanResult? Result { get; init; }
    }

    public record HttpScanResult
    {
        public required Guid RawDataBlobId { get; init; }
        public Guid? HighEnergyImage { get; init; }
        public Guid? LowEnergyImage { get; init; }
    }

    public record HttpScanProcess
    {
        public required double StartProsition { get; set; }
        public double? ActualScanLength { get; set; }
        public int? ResultCode { get; set; }
        public DateTimeOffset? CreatedAt { get; set; }
        public DateTimeOffset? StartTime { get; set; }
        public DateTimeOffset? EndTime { get; set; }
        public DateTimeOffset? UpdateTime { get; set; }
        public string? Status { get; set; }
        public string? Description { get; set; }
    }

    public record HttpScan
    {
        public required Guid Id { get; init; }
        public required string Name { get; init; } = null!;
        public string? Description { get; init; }
        public required string ScanType { get; init; } = null!;
        public required double ScanLengthMm { get; init; }
        public required double ScanWidthMm { get; init; }
        public float TableStartPosition { get; init; }
        public float ArmStartPosition { get; init; }
        public ScanSchema.ScanMode? ScanMode { get; init; }
        public HttpScanResult? Result { get; init; }
        public HttpScanProcess? Process { get; init; }

    }

    public static class Types
    {
        public static IQueryable<HttpScan> GetHttpScans(this IQueryable<ScanSchema.Scan> scanQuery, BmdDb db)
        {
            var fullInfo =
                from scan in scanQuery
                join sr in db.Scan.ScanResults on scan.Id equals sr.Id into srg
                from scanResult in srg.DefaultIfEmpty()
                join rei in db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals rei.Id into reis
                from resultEnergyImage in reis.DefaultIfEmpty()
                join ssm in db.Scan.ScanScanModes on scan.Id equals ssm.ScanId into ssms
                from scanScanMode in ssms.DefaultIfEmpty()
                join sm in db.Scan.ScanModes on scanScanMode.ScanModeId equals sm.Id into sms
                from scanMode in sms.DefaultIfEmpty()
                join procScan_ in db.Process.ScanProcesses on scan.Id equals procScan_.ScanId into procScans
                from scanProcess in procScans.DefaultIfEmpty()
                join proc_ in db.Process.Processes on scanProcess.Id equals proc_.Id into processes
                from process in processes.DefaultIfEmpty()
                select scan.ToHttpScan(scanMode, scanProcess == null ? null : scanProcess.ToHttpScanProcess(process), scanResult, resultEnergyImage);

            return fullInfo;
        }

        public static HttpScanResult ToHttpScanResult(this ScanSchema.ScanResult result, ScanSchema.ResultEnergyImage? resultEnergyImage) =>
            new HttpScanResult
            {
                RawDataBlobId = result.RawDataBlobId,
                HighEnergyImage = resultEnergyImage?.HighEnergyImageId,
                LowEnergyImage = resultEnergyImage?.LowEnergyImageId,
            };


        public static HttpScanProcess ToHttpScanProcess(
            this ProcessSchema.ScanProcess scanProcess,
            ProcessSchema.Process process) =>
            new HttpScanProcess
            {
                StartProsition = scanProcess.StartProsition,
                ActualScanLength = scanProcess.ActualScanLength,
                ResultCode = scanProcess.ResultCode,
                CreatedAt = process.CreatedAt,
                StartTime = process.StartTime,
                EndTime = process.EndTime,
                UpdateTime = process.UpdateTime,
                Status = process.Status,
                Description = process.Description
            };

        public static HttpScan ToHttpScan(
            this ScanSchema.Scan scan,
            ScanSchema.ScanMode? mode,
            HttpScanProcess? process,
            ScanSchema.ScanResult? sr,
            ScanSchema.ResultEnergyImage? resultEnergyImage) =>
            new HttpScan
            {
                Id = scan.Id,
                Name = scan.Name,
                Description = scan.Description,
                ScanType = scan.ScanType,
                ScanLengthMm = scan.ScanLengthMm,
                ScanWidthMm = scan.ScanWidthMm,
                TableStartPosition = scan.TableStartPosition,
                ArmStartPosition = scan.ArmStartPosition,
                ScanMode = mode,
                Process = process,
                Result = sr?.ToHttpScanResult(resultEnergyImage)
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
