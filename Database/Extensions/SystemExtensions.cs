using DataModel;
using LinqToDB;
using static DataModel.SystemSchema;

namespace DataModel
{
    public static partial class SystemSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this AnalyseResultSetting analyseResultSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(analyseResultSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this DefaultSetting defaultSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(defaultSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this DicomSetting dicomSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(dicomSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this HisSetting hisSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(hisSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this ReportTemplateSetting reportTemplateSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(reportTemplateSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Setting setting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(setting, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this AnalyseResultSetting analyseResultSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(analyseResultSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this DefaultSetting defaultSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(defaultSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this DicomSetting dicomSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(dicomSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this HisSetting hisSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(hisSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ReportTemplateSetting reportTemplateSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(reportTemplateSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this Setting setting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(setting, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Deletes
        public static async Task<int> DeletDbAsync(this AnalyseResultSetting analyseResultSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(analyseResultSetting, null, null, null, null, TableOptions.NotSet, cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(analyseResultSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {analyseResultSetting.Id}");
            await setting.DeletDbAsync(db,cancel);
            return i;
        }

        public static async Task<int> DeletDbAsync(this DefaultSetting defaultSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(defaultSetting, null, null, null, null, TableOptions.NotSet, cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(defaultSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {defaultSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }
        public static async Task<int> DeletDbAsync(this DicomSetting dicomSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(dicomSetting, null, null, null, null, TableOptions.NotSet, cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(dicomSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {dicomSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }
        public static async Task<int> DeletDbAsync(this HisSetting hisSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(hisSetting, null, null, null, null, TableOptions.NotSet, cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(hisSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {hisSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }
        public static async Task<int> DeletDbAsync(this ReportTemplateSetting reportTemplateSetting, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(reportTemplateSetting, null, null, null, null, TableOptions.NotSet, cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(reportTemplateSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {reportTemplateSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
            return i;
        }
        public static Task<int> DeletDbAsync(this Setting setting, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(setting, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion
    }
}
