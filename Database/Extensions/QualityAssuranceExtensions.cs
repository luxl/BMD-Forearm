using LinqToDB;

namespace DataModel
{
    public static partial class QualityAssuranceSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this QualityAssurance qualityAssurance, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(qualityAssurance, token: cancel);

        public static Task<int> InsertToDbAsync(this Report report, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(report, token: cancel);

        public static Task<int> InsertToDbAsync(this Result result, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(result, token: cancel);
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this QualityAssurance qualityAssurance, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(qualityAssurance, token: cancel);

        public static Task<int> UpdateDbAsync(this Report report, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(report, token: cancel);

        public static Task<int> UpdateDbAsync(this Result result, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(result, token: cancel);
        #endregion
    }
}
