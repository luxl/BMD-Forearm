using LinqToDB;

namespace DataModel
{
    public static partial class StorageSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Blob blob, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(blob, null, null, null, null, TableOptions.NotSet, cancel);

        public static async Task InsertImageBlobToDbAsync(
            this Blob blob,
            ImageSchema.Image image,
            ImageSchema.ImageAffine imageAffine,
            ImageSchema.ImageShape imageShape,
            IDataContext db,
            CancellationToken cancel = default
        )
        {
            await blob.InsertToDbAsync(db, cancel);
            await image.InsertImageToDbAsync(imageAffine, imageShape, db, cancel);
        }

        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Blob blob, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(blob, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Delete
        public static Task<int> DeleteDbAsync(this Blob blob, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(blob, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<Blob> table, Guid bid, CancellationToken cancel = default)
            => table.Where(b => b.Id == bid).DeleteAsync(cancel);

        #endregion
    }
}
