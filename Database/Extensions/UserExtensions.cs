using DataModel;
using LinqToDB;

namespace DataModel
{
    public static partial class UserSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this User user, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(user, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Department department, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(department, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Doctor doctor, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(doctor, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this LoginUser loginUser, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(loginUser, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this LoginUserPassword loginUserPassword, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(loginUserPassword, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this LoginUserSetting loginUserSetting, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(loginUserSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Operator @operator, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(@operator, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this User user, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(user, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this Department department, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(department, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this Doctor doctor, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(doctor, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this LoginUser loginUser, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(loginUser, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this LoginUserPassword loginUserPassword, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(loginUserPassword, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this LoginUserSetting loginUserSetting, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(loginUserSetting, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsyncc(this Operator @operator, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(@operator, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

/*        #region Deletes
        public static async Task<int> DeletDbAsync(this Department department, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(analyseResultSetting, null, null, null, null, TableOptions.NotSet, cancel);
            var sysContext = new SystemSchema.DataContext(db);
            var setting = await sysContext.Settings.FindAsync(analyseResultSetting.Id, cancel) ?? throw new Exception($"Cannot find setting with id {analyseResultSetting.Id}");
            await setting.DeletDbAsync(db, cancel);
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
        public static Task<int> DeletDbAsync(this User user, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(user, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion*/
    }
}
