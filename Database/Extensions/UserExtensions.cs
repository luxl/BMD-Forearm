using LinqToDB;

namespace DataModel
{
    public static partial class UserSchema
    {
        //TODO: add default setting for user
        #region Inserts
        public static Task<int> InsertToDbAsync(this Worker user, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(user, null, null, null, null, TableOptions.NotSet, cancel);
        public static Task<int> InsertOrReplaceToDbAsync(this Worker user, IDataContext db, CancellationToken cancel = default)
            => db.InsertOrReplaceAsync(user, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Department department, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(department, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Doctor doctor, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(doctor, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Operator @operator, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(@operator, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Worker user, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(user, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this Department department, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(department, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this Doctor doctor, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(doctor, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsyncc(this Operator @operator, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(@operator, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion
        #region Check Operator Valid
        public static async Task<bool> CheckOperatorExistByOpId(this IdentityUser user, Guid operatorId, IDataContext db, CancellationToken cancel = default)
        {
            var userContext = new UserSchema.DataContext(db);

            return await userContext.Operators.Where(o => o.UserId == user.Id && o.OperatorId == operatorId).AnyAsync(cancel);
        }

        public static async Task<bool> CheckOperatorExistByWorkId(this IdentityUser user, string workId, IDataContext db, CancellationToken cancel = default)
        {
            var userContext = new UserSchema.DataContext(db);
            var opQuery =
               from op in userContext.Operators.Where(o => o.UserId == user.Id)
               join worker in userContext.Workers on op.OperatorId equals worker.Id
               where worker.WorkId == workId
               select worker;

            return await opQuery.AnyAsync(cancel);
        }
        #endregion
        #region Add to Operator
        public static async Task<int> AddToOperator(this Worker worker, Guid userId, IDataContext db, CancellationToken cancel = default)
        {
            var op = new Operator
            {
                UserId = userId,
                OperatorId = worker.Id
            };
            return await op.InsertToDbAsync(db, cancel);
        }
        public static async Task<int> AddOperator(this IdentityUser user, Worker worker, IDataContext db, CancellationToken cancel = default)
        {
            await worker.InsertOrReplaceToDbAsync(db, cancel);

            return await worker.AddToOperator(user.Id, db, cancel);
        }
        #endregion
        #region Update to Operator

        public static async Task<int> UpdateOperator(this IdentityUser user, Worker worker, IDataContext db, CancellationToken cancel = default)
        {
            return await worker.InsertOrReplaceToDbAsync(db, cancel);
        }
        #endregion
        // TODO: GetSetting, UpdateSetting
        #region Login User Setting


        #endregion
    }
}
