using LinqToDB;

namespace DataModel
{
    public static partial class ImageSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Image image, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(image, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this ImageAffine imageAffine, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(imageAffine, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this ImageShape imageShape, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(imageShape, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this ImageRoi imageRoi, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(imageRoi, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion
        
        #region Update
        public static Task<int> UpdateDbAsync(this Image image, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(image, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ImageAffine imageAffine, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(imageAffine, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ImageShape imageShape, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(imageShape, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ImageRoi imageRoi, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(imageRoi, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion
        
        #region FullInsertImageToDbAsync
        public static async Task InsertImageToDbAsync(this Image image, ImageAffine imageAffine, ImageShape imageShape, IDataContext db, CancellationToken cancel = default)
        {
            await image.InsertToDbAsync(db, cancel);
            await imageAffine.InsertToDbAsync(db, cancel);
            await imageShape.InsertToDbAsync(db, cancel);
        }
        #endregion
    }
}
