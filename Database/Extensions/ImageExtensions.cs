using LinqToDB;

namespace DataModel
{
    public static partial class ImageSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Image image, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(image, token: cancel);

        public static Task<int> InsertToDbAsync(this ImageAffine imageAffine, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(imageAffine, token: cancel);

        public static Task<int> InsertToDbAsync(this ImageShape imageShape, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(imageShape, token: cancel);

        public static Task<int> InsertToDbAsync(this ImageRoi imageRoi, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(imageRoi, token: cancel);

        public static Task<int> InsertToDbAsync(this ImageMask mask, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(mask, token: cancel);
        public static Task<int> InsertToDbAsync(this ImageScale scale, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scale, token: cancel);
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Image image, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(image, token: cancel);

        public static Task<int> UpdateDbAsync(this ImageAffine imageAffine, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(imageAffine, token: cancel);

        public static Task<int> UpdateDbAsync(this ImageShape imageShape, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(imageShape, token: cancel);

        public static Task<int> UpdateDbAsync(this ImageRoi imageRoi, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(imageRoi, token: cancel);

        public static Task<int> UpdateDbAsync(this ImageMask mask, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(mask, token: cancel);
        #endregion

        #region Delete
        public static Task<int> DeleteDbAsync(this Image image, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(image, token: cancel);

        public static Task<int> DeleteDbAsync(this ImageAffine imageAffine, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(imageAffine, token: cancel);

        public static Task<int> DeleteDbAsync(this ImageShape imageShape, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(imageShape, token: cancel);

        public static Task<int> DeleteDbAsync(this ImageRoi imageRoi, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(imageRoi, token: cancel);

        public static Task<int> DeleteDbAsync(this ImageMask mask, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(mask, token: cancel);
        public static Task<int> DeleteDbAsync(this ImageScale scale, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(scale, token: cancel);
        public static Task<int> DeleteByIdAsync(this ITable<Image> table, Guid imgId, CancellationToken cancel = default)
            => table.Where(img => img.Id == imgId).DeleteAsync(cancel);
        public static Task<int> DeleteByIdAsync(this ITable<ImageScale> table, Guid imgId, CancellationToken cancel = default)
            => table.Where(img => img.Id == imgId).DeleteAsync(cancel);
        public static Task<int> DeleteByIdAsync(this ITable<ImageAffine> table, Guid imgId, CancellationToken cancel = default)
            => table.Where(img => img.Id == imgId).DeleteAsync(cancel);

        public static Task<int> DeleteByIdAsync(this ITable<ImageShape> table, Guid imgId, CancellationToken cancel = default)
            => table.Where(img => img.Id == imgId).DeleteAsync(cancel);

        public static Task<int> DeleteByIdAsync(this ITable<ImageRoi> table, Guid imgId, CancellationToken cancel = default)
            => table.Where(img => img.Id == imgId).DeleteAsync(cancel);

        public static Task<int> DeleteByMaskIdAsync(this ITable<ImageMask> table, Guid maskId, CancellationToken cancel = default)
            => table.Where(m => m.MaskId == maskId).DeleteAsync(cancel);
        public static Task<int> DeleteByImageIdAsync(this ITable<ImageMask> table, Guid imgId, CancellationToken cancel = default)
            => table.Where(m => m.ImageId == imgId).DeleteAsync(cancel);

        public static async Task DeleteAffineAsync(this Image image, IDataContext db, CancellationToken cancel = default)
        {
            var imgContext = new ImageSchema.DataContext(db);
            var affine = await imgContext.ImageAffines.FindAsync(image.Id, cancel);
            if (affine != null)
            {
                await affine.DeleteDbAsync(db, cancel);
            }
        }

        public static async Task DeleteShapeAsync(this Image image, IDataContext db, CancellationToken cancel = default)
        {
            var imgContext = new ImageSchema.DataContext(db);
            var shape = await imgContext.ImageShapes.FindAsync(image.Id, cancel);
            if (shape != null)
            {
                await shape.DeleteDbAsync(db, cancel);
            }
        }

        public static async Task DeleteRoiAsync(this Image image, IDataContext db, CancellationToken cancel = default)
        {
            var imgContext = new ImageSchema.DataContext(db);
            var rois = await imgContext.ImageRois.FindAsync(image.Id, cancel);
            if (rois != null)
            {
                await rois.DeleteDbAsync(db, cancel);
            }
        }
        public static async Task DeleteMaskAsync(this Image image, IDataContext db, CancellationToken cancel = default)
        {
            var imgContext = new ImageSchema.DataContext(db);
            await imgContext.ImageMasks.Where(im => im.ImageId == image.Id).DeleteAsync(cancel);
        }

        public static async Task DeleteScaleAsync(this Image image, IDataContext db, CancellationToken cancel = default)
        {
            var imgContext = new ImageSchema.DataContext(db);
            await imgContext.ImageScales.Where(im => im.Id == image.Id).DeleteAsync(cancel);
        }
        /// <summary>
        /// This method will delete the following elements:
        /// <list>
        /// <item>
        /// <description>Image</description>
        /// </item>
        /// <item>
        /// <description>ImageAffine</description>
        /// </item>
        /// <item>
        /// <description>ImageShape</description>
        /// </item>
        /// <item>
        /// <description>ImageRoi</description>
        /// </item>
        /// <item>
        /// <description>Blob</description>
        /// </item>
        /// </list>
        /// </summary>
        /// <returns>Task</returns>
        public static async Task FullDeleteDbAsync(this Image image, IDataContext db, CancellationToken cancel = default)
        {
            await image.DeleteAffineAsync(db, cancel);
            await image.DeleteShapeAsync(db, cancel);
            await image.DeleteRoiAsync(db, cancel);
            await image.DeleteMaskAsync(db, cancel);
            await image.DeleteScaleAsync(db, cancel);
            await image.DeleteDbAsync(db, cancel);
            var blob = await image.GetBlob(db, cancel);
            await blob.DeleteDbAsync(db, cancel);
        }

        /// <summary>
        /// This method will delete the following elements:
        /// <list>
        /// <item>
        /// <description>Image</description>
        /// </item>
        /// <item>
        /// <description>ImageAffine</description>
        /// </item>
        /// <item>
        /// <description>ImageShape</description>
        /// </item>
        /// <item>
        /// <description>ImageRoi</description>
        /// </item>
        /// <item>
        /// <description>Blob</description>
        /// </item>
        /// </list>
        /// </summary>
        /// <returns>Task</returns>
        public static async Task FullDeleteDbAsync(this ITable<Image> table, Guid imgId, CancellationToken cancel = default)
        {
            var imgContext = new ImageSchema.DataContext(table.DataContext);

            await imgContext.ImageAffines.DeleteByIdAsync(imgId, cancel);
            await imgContext.ImageShapes.DeleteByIdAsync(imgId, cancel);
            await imgContext.ImageRois.DeleteByIdAsync(imgId, cancel);
            await imgContext.ImageMasks.DeleteByImageIdAsync(imgId, cancel);
            await imgContext.ImageScales.DeleteByIdAsync(imgId, cancel);

            await table.DeleteByIdAsync(imgId, cancel);

            /*            var blobContext = new StorageSchema.DataContext(db);
                        await blobContext.Blobs.DeleteByIdAsync(imgId, cancel);*/
        }
        #endregion

        #region FullInsertImageToDbAsync
        public static async Task InsertImageToDbAsync(this Image image, ImageAffine imageAffine, ImageShape imageShape, ImageScale? scale, IDataContext db, CancellationToken cancel = default)
        {
            await image.InsertToDbAsync(db, cancel);
            await imageAffine.InsertToDbAsync(db, cancel);
            await imageShape.InsertToDbAsync(db, cancel);
            if(scale is not null)
            {
                await scale.InsertToDbAsync(db, cancel);
            }
        }
        #endregion

        #region GetBlob
        public static async Task<StorageSchema.Blob> GetBlob(this Image image, IDataContext db, CancellationToken cancel = default)
        {
            var blobContext = new StorageSchema.DataContext(db);
            var blob = (await blobContext.Blobs.FindAsync(image.Id, cancel)) ?? throw new Exception($"Image Blob with id {image.Id} not exits");
            return blob;
        }

        #endregion
    }
}
