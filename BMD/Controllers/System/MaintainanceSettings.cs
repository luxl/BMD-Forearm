using DataModel;
using LinqToDB;

namespace BMD.Controllers.System
{
    public record HttpMaintainanceFunctionalSettings
    {
        public required bool EnforceQaDaily { get; init; }
    }

    public record MaintainanceSettings
    {
        public required HttpMaintainanceFunctionalSettings FunctionalSettings { get; init; }   
    }

    public static class MaintainanceSettingsExtension
    {
        public static async Task SaveToDbAsync(this MaintainanceSettings maintainanceSettings, BmdDb db, CancellationToken cancel)
        {
            var funSetting = await db.System.MaintainanceFunctionalSettings.SingleAsync(cancel);
            funSetting.EnforceQaDaily = maintainanceSettings.FunctionalSettings.EnforceQaDaily;
            await funSetting.UpdateDbAsync(db, cancel);
        }
    }
}
