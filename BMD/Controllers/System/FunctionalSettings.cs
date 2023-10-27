using DataModel;
using FSharpPlus.Control;

namespace BMD.Controllers.System
{
    public record ProtocolTemplatesSetting
    {
        public required ProtocolSchema.Protocol Protocol { get; set; }
        public required bool IsDisplayable { get; set; }
    }

    public record FunctionalSettings
    {
        public required IEnumerable<ProtocolTemplatesSetting> ProtocolTemplatesSetting { get; set; }
        public required SystemSchema.AnalyzeSetting AnalyzeSetting { get; set; }
        public required SystemSchema.ReportSetting ReportSetting { get; set; }
    }
}
