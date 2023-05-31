using LinqToDB;

namespace DataModel
{
    public static partial class PatientSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Patient patient, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(patient, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this RiskFactor riskFactor, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(riskFactor, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Patient patient, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(patient, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this RiskFactor riskFactor, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(riskFactor, null, null, null, null, TableOptions.NotSet, cancel);
        /*
                public static Task<int> AddRiskFactor(this Patient patient, IDataContext db, CancellationToken cancel = default)
                {
                    db.InsertAsync(patient, null, null, null, null, TableOptions.NotSet, cancel)
                }*/
        #endregion
    }
}
