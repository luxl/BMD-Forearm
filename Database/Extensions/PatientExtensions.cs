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

        #region Delete
        #region RiskFactor
        public static Task<int> DeleteDbAsync(this RiskFactor riskFactor, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(riskFactor, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<RiskFactor> table, Guid riskFactorId, CancellationToken cancel = default)
            => table.Where(s => s.Id == riskFactorId).DeleteAsync(cancel);
        
        public static Task<int> DeleteByPatientIdAsync(this ITable<RiskFactor> table, Guid patientId, CancellationToken cancel = default)
            => table.Where(s => s.PatientId == patientId).DeleteAsync(cancel);
        #endregion
        #region RiskFactor
        public static Task<int> DeleteDbAsync(this Patient patient, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(patient, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<Patient> table, Guid patientId, CancellationToken cancel = default)
            => table.Where(s => s.Id == patientId).DeleteAsync(cancel);
        
        private static async Task PatientDeleteRelatedAsync(Guid patientId, IDataContext db, CancellationToken cancel = default)
        {
            var studyContext = new StudySchema.DataContext(db);
            var studys = await studyContext.Studies.FindByPatientIdAsync(patientId, cancel);
            foreach(var study in studys) 
            { 
                await study.FullDeleteDbAsync(db, cancel);
            }

            var patientContext = new PatientSchema.DataContext(db);
            await patientContext.RiskFactors.DeleteByPatientIdAsync(patientId, cancel);
        }

        public static async Task FullDeleteDbAsync(this Patient patient, IDataContext db, CancellationToken cancel = default)
        {
            await PatientDeleteRelatedAsync(patient.Id, db, cancel);
            await patient.DeleteDbAsync(db, cancel);
        }

        public static async Task FullDeleteByAnalysisIdAsync(this ITable<Patient> table, Guid patientId, IDataContext db, CancellationToken cancel = default)
        {
            await PatientDeleteRelatedAsync(patientId, db, cancel);
            await table.DeleteByIdAsync(patientId, cancel);
        }
        #endregion
        #endregion
    }
}
