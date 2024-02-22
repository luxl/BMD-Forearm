using LinqToDB;

namespace DataModel
{
    public static partial class SystemSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this AnalyzeSetting analyseResultSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(analyseResultSetting, token: cancel);

        public static Task<int> InsertToDbAsync(this ReportSetting reportSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(reportSetting, token: cancel);

        public static Task<int> InsertToDbAsync(this DefaultSetting defaultSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(defaultSetting, token: cancel);

        public static Task<int> InsertToDbAsync(this DicomSetting dicomSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(dicomSetting, token: cancel);

        public static Task<int> InsertToDbAsync(this HisSetting hisSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(hisSetting, token: cancel);

        public static Task<int> InsertToDbAsync(this ReportTemplateSetting reportTemplateSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(reportTemplateSetting, token: cancel);

        public static Task<int> InsertToDbAsync(this Setting setting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(setting, token: cancel);
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this AnalyzeSetting analyseResultSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(analyseResultSetting, token: cancel);
        public static Task<int> UpdateDbAsync(this ReportSetting reportSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(reportSetting, token: cancel);
        public static Task<int> UpdateDbAsync(this DefaultSetting defaultSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(defaultSetting, token: cancel);

        public static Task<int> UpdateDbAsync(this DicomSetting dicomSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(dicomSetting, token: cancel);

        public static Task<int> UpdateDbAsync(this HisSetting hisSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(hisSetting, token: cancel);

        public static Task<int> UpdateDbAsync(this ReportTemplateSetting reportTemplateSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(reportTemplateSetting, token: cancel);
        public static Task<int> UpdateDbAsync(this MaintainanceFunctionalSetting maintainanceFunctionalSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(maintainanceFunctionalSetting, token: cancel);
        public static Task<int> UpdateDbAsync(this Setting setting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(setting, token: cancel);
        #endregion

        #region Deletes
        public static async Task<int> DeletDbAsync(this AnalyzeSetting analyseResultSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(analyseResultSetting, token: cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(analyseResultSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {analyseResultSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }
        public static async Task<int> DeletDbAsync(this ReportSetting reportSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(reportSetting, token: cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(reportSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {reportSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }


        public static async Task<int> DeletDbAsync(this DefaultSetting defaultSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(defaultSetting, token: cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(defaultSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {defaultSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }
        public static async Task<int> DeletDbAsync(this DicomSetting dicomSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(dicomSetting, token: cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(dicomSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {dicomSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }
        public static async Task<int> DeletDbAsync(this HisSetting hisSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(hisSetting, token: cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(hisSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {hisSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }
        public static async Task<int> DeletDbAsync(this ReportTemplateSetting reportTemplateSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(reportTemplateSetting, token: cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(reportTemplateSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {reportTemplateSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }
        public static Task<int> DeletDbAsync(this Setting setting, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(setting, token: cancel);
        #endregion
    }
}
