using LinqToDB;

namespace DataModel
{
    public static partial class UserSchema
    {
        //TODO: add default setting for user
        #region Inserts
        public static Task<int> InsertToDbAsync(this Worker user, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(user, null, null, null, null, TableOptions.NotSet, cancel);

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

        // TODO : use Argon2 开新项目
        #region Login User Password
        /*        public static byte[] GenerateSalt()
                {
                    return RandomNumberGenerator.GetBytes(64);
                }

                public static Task GetPasswordHash(this User user, string newPassword)
                {
                    var h = SHA
                }

                public static Task ChangePassword(this User user, string newPassword)
                {

                }*/

        #endregion

        // TODO: GetSetting, UpdateSetting
        #region Login User Setting


        #endregion
    }
}
