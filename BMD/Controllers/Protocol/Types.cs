using BMD.Controllers.Analyze;
using BMD.Controllers.Scan;
using DataModel.Types;
using DataModel;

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
    public static class Types
    {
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
