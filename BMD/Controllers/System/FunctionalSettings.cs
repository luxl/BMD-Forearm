using DataModel;
using FSharpPlus.Control;

namespace BMD.Controllers.System
{
    public record ProtocolTemplatesSetting
    {
        public required IEnumerable<ProtocolSchema.Protocol> Displays { get; set; }
        public required IEnumerable<ProtocolSchema.Protocol> Hides { get; set; }
    }

    public record FunctionalSettings
    {
        public required ProtocolTemplatesSetting ProtocolTemplatesSetting { get; set; }
        public required SystemSchema.AnalyzeSetting AnalyzeSetting { get; set; }
        public required SystemSchema.ReportSetting ReportSetting { get; set; }
    }
}
