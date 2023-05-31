using LinqToDB;
using static DataModel.ImageSchema;

namespace DataModel
{
    public static partial class StorageSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Blob blob, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(blob, null, null, null, null, TableOptions.NotSet, cancel);

        public static async Task InsertImageBlobToDbAsync(this Blob blob, Image image, ImageAffine imageAffine, ImageShape imageShape, IDataContext db, CancellationToken cancel = default)
        {
            await blob.InsertToDbAsync(db, cancel);
            await image.InsertImageToDbAsync(imageAffine, imageShape, db, cancel);
        }

        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Blob blob, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(blob, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

    }
}
