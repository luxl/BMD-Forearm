using DataModel;
using DataModel.Types;
using HQLHttpLibrary;
using LinqToDB;
using LinqToDB.Linq;
using Microsoft.OpenApi.Extensions;
using System.Linq.Expressions;
using System.Reflection.Metadata;

namespace BMD.Initial
{
    public static class InitDbTypes
    {
        public static async Task Run(BmdDb db, CancellationToken cancel = default)
        {
            await db.CheckEnumAndInsert<DataModel.Types.Patient.Sex, PatientSchema.Sex>(s => s.Sex1, cancel);
            await db.CheckEnumAndInsert<DataModel.Types.Patient.Race, PatientSchema.Race>(s => s.Race1, cancel);
            await db.CheckEnumAndInsert<DataModel.Types.Image.RoiType, ImageSchema.RoiType>(s => s.RoiType1, cancel);
            await db.CheckEnumAndInsert<DataModel.Types.Image.DataType, ImageSchema.DataType>(s => s.DataType1, cancel);
            await db.CheckEnumAndInsert<DataModel.Types.Blob.BlobType, StorageSchema.BlobType>(s => s.Type, cancel);
            await db.CheckEnumAndInsert<DataModel.Types.Analyze.AnalyzeType, AnalysisSchema.Type>(s => s.Type1, cancel);
            await db.CheckEnumAndInsert<DataModel.Types.Scan.ScanType, ScanSchema.Type>(s => s.Type1, cancel);


  /*          await CheckEnum<DataModel.Types.Patient.Sex>(db.Patient.Sexes.Select(s => s.Sex1), async (s, cancel) =>
            {
                var sex = new PatientSchema.Sex { Sex1 = s.Get() };
                await db.InsertAsync(sex);
            });

            await CheckEnum<DataModel.Types.Patient.Race>(db.Patient.Races.Select(r => r.Race1), async (r, cancel) =>
            {
                var race = new PatientSchema.Race { Race1 = r.ToString() };
                await db.InsertAsync(race);
            });

            await CheckEnum<DataModel.Types.ImageRoiType>(db.Image.RoiTypes.Select(r => r.RoiType1), async (r, cancel) =>
            {
                var roiType = new ImageSchema.RoiType { RoiType1 = r.ToString() };
                await db.InsertAsync(roiType);
            });

            await CheckEnum<DataModel.Types.ImageDataType>(db.Image.DataTypes.Select(d => d.DataType1), async (d, cancel) =>
            {
                var dataType = new ImageSchema.DataType { DataType1 = d.ToString() };
                await db.InsertAsync(dataType);
            }) ;

            await CheckEnum<DataModel.Types.BlobType>(db.Storage.BlobTypes.Select(b => b.Type), async (b, cancel) =>
            {
                var blobType = new StorageSchema.BlobType { Type = b.ToString() };
                await db.InsertAsync(blobType);
            });

            await CheckEnum<DataModel.Types.AnalyzeType>(db.Analysis.Types.Select(a => a.Type1), async (a, cancel) =>
            {
                var analyzeType = new AnalysisSchema.Type { Type1 = a.ToString() };
                await db.InsertAsync(analyzeType);
            });

            await CheckEnum<DataModel.Types.ScanType>(db.Scan.Types.Select(a => a.Type1), async (a, cancel) =>
            {
                var scanType = new ScanSchema.Type { Type1 = a.ToString() };
                await db.InsertAsync(scanType);
            });*/

        }
        private static async Task CheckEnum<TEnum>(IQueryable<string> table, Func<TEnum, string> enumStringMap, Func<TEnum, Task> lostValueHandler, CancellationToken cancel = default) where TEnum : struct, Enum
        {
            var enumTypes = Enum.GetValues<TEnum>();
            IList<string> tableValues = await table.ToArrayAsync(cancel);
            var lostVal = 
                enumTypes
                    .Where(s => !tableValues.Contains(enumStringMap(s)));
            foreach (var val in lostVal)
            {
                await lostValueHandler(val);
            }
        }

        public static Task CheckEnumAndInsert<TEnum, DbType>(
            this BmdDb db,
            Expression<Func<DbType, string>> tableTypeGetter,
            CancellationToken cancel = default
        ) where TEnum : struct, Enum where DbType : class
        {
            var table = db.GetTable<DbType>();
            return CheckEnum<TEnum>(
                table.Select(tableTypeGetter).AsQueryable(),
                e => e.GetEnumDisplayName(),
                e =>
                {
                    var _type = e.GetEnumDisplayName();
                    return table.Value(tableTypeGetter, _type).InsertAsync(cancel);
                },
                cancel);
        }
    }
}
