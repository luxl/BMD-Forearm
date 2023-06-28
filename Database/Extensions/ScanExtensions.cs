using LinqToDB;
using static DataModel.ProtocolSchema;

namespace DataModel
{
    public static partial class ScanSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Scan scan, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scan, null, null, null, null, TableOptions.NotSet, cancel);

        private static async Task BindProtocolAsync(this Scan scan, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            await BindProtocolAsync(scan.Id, protocolId, index, db, cancel);
        }

        private static async Task BindProtocolAsync(Guid scanId, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var studyProtocol = new ProtocolScan
            {
                ScanId = scanId,
                ProtocolId = protocolId,
                Index = index,
            };
            await studyProtocol.InsertToDbAsync(db, cancel);
        }

        public static async Task BindProtocolToDbAsync(Guid scanId, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var scanContext = new ScanSchema.DataContext(db);
            await scanContext.ProtocolScans.AppendIndexAsync(protocolId, index, cancel);
            await BindProtocolAsync(scanId, protocolId, index, db, cancel);
        }
        public static async Task BindProtocolToDbAsync(this Scan scan, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            await BindProtocolToDbAsync(scan.Id, protocolId, index, db, cancel);
        }

        public static async Task BindProtocolAsLastProtocolToDbAsync(Guid scanId, Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            var scanContext = new ScanSchema.DataContext(db);
            var index = await scanContext.ProtocolScans.GetLastIndexAsync(protocolId, cancel);
            await BindProtocolAsync(scanId, protocolId, index + 1, db, cancel);
        }
        public static async Task BindProtocolAsLastProtocolToDbAsync(this Scan scan, Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            await BindProtocolAsLastProtocolToDbAsync(scan.Id, protocolId, db, cancel);
        }
        public static async Task InsertAndBindProtocolToDbAsync(this Scan scan, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            await scan.InsertToDbAsync(db, cancel);
            await scan.BindProtocolToDbAsync(protocolId, index, db, cancel);
        }

        public static async Task InsertAndBindProtocolAsLastToDbAsync(this Scan scan, Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            await scan.InsertToDbAsync(db, cancel);
            await scan.BindProtocolAsLastProtocolToDbAsync(protocolId, db, cancel);
        }

        public static async Task InsertAndBindStudyAsFirstToDbAsync(this Scan scan, Guid protocolId, IDataContext db, CancellationToken cancel = default)
        {
            await scan.InsertToDbAsync(db, cancel);
            await scan.BindProtocolToDbAsync(protocolId, 1, db, cancel);
        }

        public static Task<int> InsertToDbAsync(this ProtocolScan protocolScan, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(protocolScan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this ScanResult scanResult, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scanResult, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this ScanParamTemplate scanParamTemplate, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scanParamTemplate, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region AddAnalysis
        public static Task AddUnexistedAnalysisAsync(this Scan scan, AnalysisSchema.Analysis analysis, IDataContext db, CancellationToken cancel = default)
            => analysis.InsertToDbAndBindScanAsync(scan.Id, db, cancel);
        public static Task AddExistedAnalysisAsync(this Scan scan, Guid analysisId, IDataContext db, CancellationToken cancel = default)
            => AnalysisSchema.BindScanAsync(analysisId, scan.Id, db, cancel);
        #endregion

        #region AddResult
/*        public static Task AddResultAsync(this Scan scan, Guid, IDataContext db, CancellationToken cancel = default)
        {
            var res = new ScanResult
            {
                Id = scan.Id,
                I
            }
        }*/
        #endregion
        
        #region Update
        public static Task<int> UpdateDbAsync(this Scan scan, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ProtocolScan protocolScan, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(protocolScan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ScanResult scanResult, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scanResult, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ScanParamTemplate scanParamTemplate, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scanParamTemplate, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Copy

        public static Scan Clone(this Scan scan, Guid newId)
        {
            var newScan = new Scan
            {
                Id = newId,
                Name = scan.Name,
                Description = scan.Description,
                ScanType = scan.ScanType,
                ScanLengthMm = scan.ScanLengthMm,
                ScanWidthMm = scan.ScanWidthMm,
                TubeVoltageKv = scan.TubeVoltageKv,
                TubeCurrentMa = scan.TubeCurrentMa,
                ScanParamTemplateName = scan.ScanParamTemplateName
            };

            return newScan;
        }

        public static async Task<Scan> CopyAsync(this Scan scan, Guid newId, IDataContext db, CancellationToken cancel = default)
        {
            var newScan = scan.Clone(newId);

            await newScan.InsertToDbAsync(db, cancel);
            return newScan;
        }

        public static async Task<Scan> CopyAndBindProtocolAsync(this Scan scan, Guid newId, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var newScan = scan.Clone(newId);

            await newScan.InsertAndBindProtocolToDbAsync(protocolId, index, db, cancel);
            return newScan;
        }
        #endregion

        #region Find
        public static Task<ProtocolScan[]> FindByProtocolIdAsync(this ITable<ProtocolScan> table, Guid protocolId, CancellationToken cancel = default)
            => table.Where(ps => ps.ProtocolId == protocolId).ToArrayAsync(cancel);
        #endregion

        #region ProtocolScan Index

        public static async Task<int> GetLastIndexAsync(this ITable<ProtocolScan> table, Guid targetProtocol, CancellationToken cancel = default)
        {
            var targetTable = await table.FindByProtocolIdAsync(targetProtocol, cancel);

            int? i =
                targetTable
                    .Select(x => x.Index)
                    .OrderDescending()
                    .FirstOrDefault();

            return i == null ? 0 : i.Value;
        }

        public static async Task<int> GetFirstIndexAsync(this ITable<ProtocolScan> table, Guid targetProtocol, CancellationToken cancel = default)
        {
            var targetTable = await table.FindByProtocolIdAsync(targetProtocol, cancel);

            int? i =
                targetTable
                    .Select(x => x.Index)
                    .Order()
                    .FirstOrDefault();

            return i == null ? 0 : i.Value;
        }
        public static async Task ReOrderIndexAsync(this ITable<ProtocolScan> table, Guid targetProtocol, CancellationToken cancel = default)
        {
            var targetTable = await table.FindByProtocolIdAsync(targetProtocol, cancel);
            var orderTable = targetTable.OrderBy(x => x.Index);

            int i = 1;

            foreach (var item in orderTable)
            {
                item.Index = i++;
                await item.UpdateDbAsync(table.DataContext, cancel);
            }
        }

        public static async Task AppendIndexAsync(this ITable<ProtocolScan> table, Guid targetProtocol, int indexToAdd, CancellationToken cancel = default)
        {
            var targetTable = table.Where(sp => sp.ProtocolId == targetProtocol);

            if (await targetTable.Where(sp => sp.Index == indexToAdd).AnyAsync(cancel))
            {
                await
                    targetTable
                    .Where(sp => sp.Index >= indexToAdd)
                    .UpdateAsync(sp => new ProtocolScan
                    {
                        ScanId = sp.ScanId,
                        ProtocolId = sp.ProtocolId,
                        Index = sp.Index + 1
                    });
            }
        }
        public static async Task DeleteOneIndexAsync(this ITable<ProtocolScan> table, Guid targetProtocol, int indexToDelete, CancellationToken cancel = default)
        {
            var targetTable = table.Where(sp => sp.ProtocolId == targetProtocol);

            if (!(await targetTable.Where(sp => sp.Index == indexToDelete).AnyAsync(cancel)))
            {
                await
                    targetTable
                    .Where(sp => sp.Index >= indexToDelete)
                    .UpdateAsync(sp => new ProtocolScan
                    {
                        ScanId = sp.ScanId,
                        ProtocolId = sp.ProtocolId,
                        Index = sp.Index - 1
                    });
            }
        }
        #endregion

        #region Delete
        public static Task<int> DeleteDbAsync(this ScanParamTemplate scanParamTemplate, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(scanParamTemplate, null, null, null, null, TableOptions.NotSet, cancel);

        #region ProtocolScan
        public static async Task<int> DeleteDbAsync(this ProtocolScan protocolScan, IDataContext db, CancellationToken cancel = default)
        {
            var i = await db.DeleteAsync(protocolScan, null, null, null, null, TableOptions.NotSet, cancel);
            var scanContext = new ScanSchema.DataContext(db);
            await scanContext.ProtocolScans.DeleteOneIndexAsync(protocolScan.ProtocolId, protocolScan.Index, cancel);
            return i;
        }
        public static async Task<int> DeleteByProtocolIdAsync(this ITable<ProtocolScan> table, Guid protocolId, CancellationToken cancel = default)
        {
            var i = await table.Where(ps => ps.ProtocolId == protocolId).DeleteAsync(cancel);
            await table.ReOrderIndexAsync(protocolId, cancel);
            return i;
        }
        public static async Task<int> DeleteByScanIdAsync(this ITable<ProtocolScan> table, Guid scanId, CancellationToken cancel = default)
        {
            var targetTable = table.Where(ps => ps.ScanId == scanId);
            var sp = await targetTable.SingleAsync(cancel);
            var i = await targetTable.DeleteAsync(cancel);
            await table.DeleteOneIndexAsync(sp.ProtocolId, sp.Index, cancel);
            return i;
        }
        #endregion

        #region ScanResult
        public static Task<int> DeleteDbAsync(this ScanResult scanResult, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(scanResult, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<ScanResult> table, Guid scanId, CancellationToken cancel = default)
            => table.Where(s => s.Id == scanId).DeleteAsync(cancel);
        #endregion

        #region Scan
        public static Task<int> DeleteDbAsync(this Scan scan, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(scan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<Scan> table, Guid analysisId, CancellationToken cancel = default)
            => table.Where(a => a.Id == analysisId).DeleteAsync(cancel);

        private static async Task ScanDeleteRelatedAsync(Guid scanId, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            await processContext.ScanProcesses.FullDeleteByScanIdAsync(scanId, db, cancel);

            var analysisContext = new AnalysisSchema.DataContext(db);
            var scanAnalyses = await analysisContext.ScanAnalyses.FindByScanIdAsync(scanId, cancel);
            await analysisContext.ScanAnalyses.DeleteByScanIdAsync(scanId, cancel);

            foreach(var aid in scanAnalyses.Select(sa => sa.AnalysisId))
            {
                await analysisContext.Analyses.FullDeleteByAnalysisIdAsync(aid, cancel);
            }

            var scanContext = new ScanSchema.DataContext(db);
            await scanContext.ScanResults.DeleteByIdAsync(scanId, cancel);
        }

        public static async Task FullDeleteDbAsync(this Scan scan, IDataContext db, CancellationToken cancel = default)
        {
            await ScanDeleteRelatedAsync(scan.Id, db, cancel);
            await scan.DeleteDbAsync(db, cancel);
        }

        public static async Task FullDeleteByIdAsync(this ITable<Scan> table, Guid scanId,  CancellationToken cancel = default)
        {
            await ScanDeleteRelatedAsync(scanId, table.DataContext, cancel);
            await table.DeleteByIdAsync(scanId, cancel);
        }
        #endregion
        #endregion
    }
}
