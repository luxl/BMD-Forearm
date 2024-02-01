using DataModel;
using LinqToDB;

namespace BMD.Controllers.System
{
    public record HttpSystemSettingsSaver
    {
        public required string? HospitalName { get; set; }
        public required bool AutoQaReportPrint { get; set; }
        public required bool AutoQaLogSave { get; set; }
        public required string QaLogSavePath { get; set; }
    }

    public record HttpHisSettings
    {
        public required string? ConnectionString { get; set; }
    }

    public record HttpDicomSettings
    {
        public required string DicomSavePath { get; set; }
        public required string? ServerAETitle { get; set; } = null!; // text
        public required string? ServerName { get; set; } = null!; // text
        public required UInt16? Port { get; set; }
        public required string? Host { get; set; } = null!; // text
        public required string? ClientAETitle { get; set; } = null!; // text
        public required string? ClientName { get; set; } = null!; // text
    }

    public record OtherSettingsSaver
    {
        public required HttpSystemSettingsSaver SystemParameters { get; set; }
        public required HttpHisSettings HisSettings { get; set; }
        public required HttpDicomSettings DicomSettings { get; set; }
    }

    public record HttpSystemSettingsReader
    {
        public required string ProductSerialNumber { get; set; }
        public required string? HospitalName { get; set; }
        public required bool AutoQaReportPrint { get; set; }
        public required bool AutoQaLogSave { get; set; }
        public required string QaLogSavePath { get; set; }
    }

    public record OtherSettingsReader
    {
        public required HttpSystemSettingsReader SystemParameters { get; set; }
        public required HttpHisSettings HisSettings { get; set; }
        public required HttpDicomSettings DicomSettings { get; set; }
    }

    public static class OtherSettingsExtension
    {
        public static async Task SaveToDbAsync(this OtherSettingsSaver otherSettingsSaver, BmdDb db, CancellationToken cancel)
        {
            var defSetting = await db.System.DefaultSettings.SingleAsync(cancel);
            defSetting.HospitalName = otherSettingsSaver.SystemParameters.HospitalName;
            defSetting.QaAutoPrintReport = otherSettingsSaver.SystemParameters.AutoQaReportPrint;
            defSetting.QaAutoSaveLog = otherSettingsSaver.SystemParameters.AutoQaLogSave;
            defSetting.QaLogSavePath = otherSettingsSaver.SystemParameters.QaLogSavePath;
            await defSetting.UpdateDbAsync(db, cancel);

            var hisSetting = await db.System.HisSettings.SingleAsync(cancel);
            hisSetting.ConnectionString = otherSettingsSaver.HisSettings.ConnectionString;
            await hisSetting.UpdateDbAsync(db, cancel);

            var dicomSetting = await db.System.DicomSettings.SingleAsync(cancel);
            dicomSetting.DicomSavePath = otherSettingsSaver.DicomSettings.DicomSavePath;
            dicomSetting.ServerAETitle = otherSettingsSaver.DicomSettings.ServerAETitle;
            dicomSetting.ServerName = otherSettingsSaver.DicomSettings.ServerName;
            dicomSetting.Port = otherSettingsSaver.DicomSettings.Port;
            dicomSetting.Host = otherSettingsSaver.DicomSettings.Host;
            dicomSetting.ClientAETitle = otherSettingsSaver.DicomSettings.ClientAETitle;
            dicomSetting.ClientName = otherSettingsSaver.DicomSettings.ClientName;
        await dicomSetting.UpdateDbAsync(db, cancel);
        }
    }
}
