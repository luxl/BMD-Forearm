using BMD.Controllers.Analyze;
using BMD.Controllers.Scan;
using DataModel.Types;
using DataModel;
using HQLHttpLibrary;

namespace BMD.Controllers.Protocol
{
    public record HttpProtocolScan
    {
        public required int Index { get; init; }
        public required HttpScan Scan { get; init; }

    }
    public record HttpHQLProtocol
    {
        public required Guid Id { get; init; }
        public required string Name { get; init; } = null!;
        public string? Description { get; init; }
        public HttpProtocolScan[]? Scans { get; init; }
    }

    public record HttpFullProtocolTemplates
    {
        public required IEnumerable<ProtocolSchema.Protocol> Originals { get; init; }
        public required IEnumerable<ProtocolSchema.Protocol> Customs { get; init; }
    }

    public static class Types
    {
        public static IQueryable<HttpHQLProtocol> GetHttpProtocols(this IQueryable<ProtocolSchema.Protocol> protocolQuery, BmdDb db)
        {
            var fullInfo =
                from protocol in protocolQuery
                join ps_ in db.Scan.ProtocolScans on protocol.Id equals ps_.ProtocolId into pss
                from ps in pss.DefaultIfEmpty()
                join scan_ in db.Scan.Scans on ps.ScanId equals scan_.Id into scans
                from scan in scans.DefaultIfEmpty()
                join sr_ in db.Scan.ScanResults on scan.Id equals sr_.Id into srs
                from scanResult in srs.DefaultIfEmpty()
                join rei in db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals rei.Id into reis
                from resultEnergyImage in reis.DefaultIfEmpty()
                join sm in db.Scan.ScanModes on scan.FinalScanModeId equals sm.Id into sms
                from scanMode in sms.DefaultIfEmpty()
                join procScan_ in db.Process.ScanProcesses on scan.Id equals procScan_.ScanId into procScans
                from scanProcess in procScans.DefaultIfEmpty()
                join proc_ in db.Process.Processes on scanProcess.Id equals proc_.Id into processes
                from process in processes.DefaultIfEmpty()
                select new { protocol, ps.Index, scan, scanResult, scanMode, scanProcess, process, resultEnergyImage };
                
            var result =
                from protocolWithScan in fullInfo.AsEnumerable()
                group protocolWithScan by protocolWithScan.protocol.Id into psg
                select psg.DefaultIfEmpty() into g
                select
                    g
                        .First()
                        .protocol
                        .ToHttpProtocol(
                            g.Aggregate(
                                Array.Empty<HttpProtocolScan>().AsEnumerable(),
                                (prev, curr) =>
                                    curr.scan == null
                                    ? prev
                                    : prev.Append(new HttpProtocolScan
                                    {
                                        Index = curr.Index,
                                        Scan = curr.scan.ToHttpScan(curr.scanMode,curr.scanProcess?.ToHttpScanProcess(curr.process), curr.scanResult, curr.resultEnergyImage)
                                    }))
                                    .OrderBy(s => s.Index)
                                    .ToArray()
                        );
            return result.AsQueryable();
        }

        public static HttpHQLProtocol ToHttpProtocol(this ProtocolSchema.Protocol protocols, HttpProtocolScan[]? Scans) =>
            new HttpHQLProtocol
            {
                Id = protocols.Id,
                Name = protocols.Name,
                Description = protocols.Description,
                Scans = Scans
            };

        public static ProtocolSchema.Protocol ToProtocol(this HttpHQLProtocol protocols) =>
            new ProtocolSchema.Protocol
            {
                Id = protocols.Id,
                Name = protocols.Name,
                Description = protocols.Description,
            };
    }
}
