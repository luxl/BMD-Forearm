using LinqToDB;

namespace DataModel
{
    public static partial class StorageSchema
    {
        #region Inserts
        public static async Task<int> InsertToDbAsync(this Blob blob, IDataContext db, CancellationToken cancel = default)
            => await db.InsertAsync(blob, token: cancel);

        public static async Task InsertImageBlobToDbAsync(
            this Blob blob,
            ImageSchema.Image image,
            ImageSchema.ImageAffine imageAffine,
            ImageSchema.ImageShape imageShape,
            ImageSchema.ImageScale scale,
            IDataContext db,
            CancellationToken cancel = default
        )
        {
            await blob.InsertToDbAsync(db, cancel);
            await image.InsertImageToDbAsync(imageAffine, imageShape, scale, db, cancel);
        }

        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Blob blob, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(blob, token: cancel);
        #endregion

        #region Delete
        public static async Task<int> DeleteDbAsync(this Blob blob, IDataContext db, CancellationToken cancel = default)
            => await db.DeleteAsync(blob, token: cancel);

        public static Task<int> DeleteByIdAsync(this ITable<Blob> table, Guid bid, CancellationToken cancel = default)
            => table.Where(b => b.Id == bid).DeleteAsync(cancel);

        #endregion
    }
}
