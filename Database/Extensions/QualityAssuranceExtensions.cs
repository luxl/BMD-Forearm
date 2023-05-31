using LinqToDB;

namespace DataModel
{
    public static partial class QualityAssuranceSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Calibration calibration, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(calibration, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this DetectorTest detectorTest, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(detectorTest, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this InitialTest initialTest, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(initialTest, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this MechanicTest mechanicTest, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(mechanicTest, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Model model, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(model, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this QualityAssurance qualityAssurance, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(qualityAssurance, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Report report, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(report, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Result result, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(result, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this WaterModelMeasurement waterModelMeasurement, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(waterModelMeasurement, null, null, null, null, TableOptions.NotSet, cancel);

        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Calibration calibration, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(calibration, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this DetectorTest detectorTest, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(detectorTest, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this InitialTest initialTest, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(initialTest, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this MechanicTest mechanicTest, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(mechanicTest, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this Model model, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(model, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this QualityAssurance qualityAssurance, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(qualityAssurance, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this Report report, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(report, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this Result result, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(result, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this WaterModelMeasurement waterModelMeasurement, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(waterModelMeasurement, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion
    }
}
