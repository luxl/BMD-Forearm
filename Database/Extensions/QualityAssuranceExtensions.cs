using LinqToDB;

namespace DataModel
{
    public static partial class QualityAssuranceSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Calibration calibration, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(calibration, token: cancel);

        public static Task<int> InsertToDbAsync(this DetectorTest detectorTest, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(detectorTest, token: cancel);

        public static Task<int> InsertToDbAsync(this InitialTest initialTest, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(initialTest, token: cancel);

        public static Task<int> InsertToDbAsync(this MechanicTest mechanicTest, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(mechanicTest, token: cancel);

        public static Task<int> InsertToDbAsync(this Model model, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(model, token: cancel);

        public static Task<int> InsertToDbAsync(this QualityAssurance qualityAssurance, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(qualityAssurance, token: cancel);

        public static Task<int> InsertToDbAsync(this Report report, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(report, token: cancel);

        public static Task<int> InsertToDbAsync(this Result result, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(result, token: cancel);

        public static Task<int> InsertToDbAsync(this WaterModelMeasurement waterModelMeasurement, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(waterModelMeasurement, token: cancel);

        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Calibration calibration, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(calibration, token: cancel);

        public static Task<int> UpdateDbAsync(this DetectorTest detectorTest, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(detectorTest, token: cancel);

        public static Task<int> UpdateDbAsync(this InitialTest initialTest, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(initialTest, token: cancel);

        public static Task<int> UpdateDbAsync(this MechanicTest mechanicTest, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(mechanicTest, token: cancel);

        public static Task<int> UpdateDbAsync(this Model model, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(model, token: cancel);

        public static Task<int> UpdateDbAsync(this QualityAssurance qualityAssurance, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(qualityAssurance, token: cancel);

        public static Task<int> UpdateDbAsync(this Report report, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(report, token: cancel);

        public static Task<int> UpdateDbAsync(this Result result, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(result, token: cancel);

        public static Task<int> UpdateDbAsync(this WaterModelMeasurement waterModelMeasurement, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(waterModelMeasurement, token: cancel);
        #endregion
    }
}
