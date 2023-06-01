using LinqToDB;

namespace DataModel
{
    public static partial class ScanSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Scan scan, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scan, null, null, null, null, TableOptions.NotSet, cancel);

        public static async Task InsertAndBindProtocolToDbAsync(this Scan scan, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var protocolScan = new ProtocolScan
            {
                ScanId = scan.Id,
                ProtocolId = protocolId,
                Index = index,
            };

            scan.ProtocolScan = protocolScan;

            await scan.InsertToDbAsync(db, cancel);
        }


        public static Task<int> InsertToDbAsync(this ProtocolScan protocolScan, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(protocolScan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this ScanResult scanResult, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scanResult, null, null, null, null, TableOptions.NotSet, cancel);


        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Scan scan, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ProtocolScan protocolScan, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(protocolScan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ScanResult scanResult, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scanResult, null, null, null, null, TableOptions.NotSet, cancel);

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

        #region Delete
        #region ProtocolScan
        public static Task<int> DeleteDbAsync(this ProtocolScan protocolScan, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(protocolScan, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByProtocolIdAsync(this ITable<ProtocolScan> table, Guid protocolId, CancellationToken cancel = default)
            => table.Where(ps => ps.ProtocolId == protocolId).DeleteAsync(cancel);

        public static Task<int> DeleteByScanIdAsync(this ITable<ProtocolScan> table, Guid scanId, CancellationToken cancel = default)
            => table.Where(ps => ps.ScanId == scanId).DeleteAsync(cancel);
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
                await analysisContext.Analyses.FullDeleteByAnalysisIdAsync(aid, db, cancel);
            }

            var scanContext = new ScanSchema.DataContext(db);
            await scanContext.ScanResults.DeleteByIdAsync(scanId, cancel);
        }

        public static async Task FullDeleteDbAsync(this Scan scan, IDataContext db, CancellationToken cancel = default)
        {
            await ScanDeleteRelatedAsync(scan.Id, db, cancel);
            await scan.DeleteDbAsync(db, cancel);
        }

        public static async Task FullDeleteByIdAsync(this ITable<Scan> table, Guid scanId, IDataContext db, CancellationToken cancel = default)
        {
            await ScanDeleteRelatedAsync(scanId, db, cancel);
            await table.DeleteByIdAsync(scanId, cancel);
        }
        #endregion
        #endregion
    }
}
