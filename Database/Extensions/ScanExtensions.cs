using LinqToDB;
using System.Threading.Channels;
using static DataModel.ProtocolSchema;
using static DataModel.ScanSchema;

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

        public static Task<int> InsertToDbAsync(this ScanMode scanMode, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scanMode, null, null, null, null, TableOptions.NotSet, cancel);

        public static async Task<int> BindToScanDbAsync(this ScanMode scanMode, Guid scanId, IDataContext db, CancellationToken cancel = default)
        {
            var ssm = new ScanSchema.ScanScanMode { ScanId = scanId , ScanModeId = scanMode.Id };
            return await ssm.InsertToDbAsync(db, cancel);
        }

        public static async Task InsertToAndBindToScanDbAsync(this ScanMode scanMode, Guid scanId, IDataContext db, CancellationToken cancel = default)
        {
            await db.InsertAsync(scanMode, null, null, null, null, TableOptions.NotSet, cancel);
            await scanMode.BindToScanDbAsync(scanId, db, cancel);
        }

        public static async Task AddMode(this Scan scan, ScanMode scanMode, IDataContext db, CancellationToken cancel = default)
        {
            await scanMode.InsertToAndBindToScanDbAsync(scan.Id, db, cancel);
        }

        public static Task<int> InsertToDbAsync(this ScanScanMode scanScanMode, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scanScanMode, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region props
        /*        public static IQueryable<ScanMode> Modes(this ITable<Scan> table)
                {
                    var scanContext = new DataContext(table.DataContext);
                    return 
                        from s in 
                        from ssm in scanContext.ScanScanModes.Where(v => v.ScanId == scanId)
                        join sm in scanContext.ScanModes on ssm.ScanModeId equals sm.Id
                        select sm;
                }

                public static Task<ScanMode[]> ModesAsync(this ITable<Scan> table, Guid scanId, IDataContext db, CancellationToken cancel = default)
                    => table.Modes(scanId,db).ToArrayAsync();*/
        public static IQueryable<ScanMode> Modes(this Scan scan, IDataContext db)
        {
            var scanContext = new DataContext(db);
            var query =
                from ssm in scanContext.ScanScanModes.Where(v => v.ScanId == scan.Id)
                join sm in scanContext.ScanModes on ssm.ScanModeId equals sm.Id
                select sm;

            return query;
        }

        public static Task<ScanMode[]> ModesAsync(this Scan scan, IDataContext db, CancellationToken cancel)
        {
            var query = scan.Modes(db);

            return query.ToArrayAsync(cancel);
        }

        #endregion

        #region Binds
        public static Task<int> BindScanAsync(this ScanMode mode, Guid scanId, IDataContext db, CancellationToken cancel)
        {
            var ssm = new ScanScanMode { ScanId = scanId, ScanModeId = mode.Id };

            return ssm.InsertToDbAsync(db, cancel);
        }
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

        public static Task<int> UpdateDbAsync(this ScanMode scanMode, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scanMode, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ScanScanMode scanScanMode, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scanScanMode, null, null, null, null, TableOptions.NotSet, cancel);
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
                FinalScanModeId = null
            };

            return newScan;
        }

        public static ScanMode Clone(this ScanMode scanMode, Guid newId)
        {
            var newMode = new ScanMode
            {
                Id = newId,
                Name = scanMode.Name,
                Description = scanMode.Description,
                TubeCurrentMa = scanMode.TubeCurrentMa,
                TubeVoltageKv = scanMode.TubeVoltageKv,
            };

            return newMode;
        }

/*        public static async Task<Guid?> CopyScanModeToAsync(this Scan scan, Guid newScanId, IDataContext db, CancellationToken cancel = default)
        {


            return scanFinalModeId;
        }*/

        public static async Task<Scan> CopyAsync(this Scan scan, Guid newId, IDataContext db, CancellationToken cancel = default)
        {
            var newScan = scan.Clone(newId);


            await newScan.InsertToDbAsync(db, cancel);

            var scanContext = new ScanSchema.DataContext(db);

            var scanModes =
                from ssm in scanContext.ScanScanModes.Where(s => s.ScanId == scan.Id)
                join scanMode in scanContext.ScanModes on ssm.ScanModeId equals scanMode.Id
                select scanMode;

            Guid? scanFinalModeId = null;

            foreach (var mode in await scanModes.ToArrayAsync(cancel))
            {
                var newModeId = Guid.NewGuid();
                if (scan.FinalScanModeId == mode.Id)
                {
                    scanFinalModeId = newModeId;
                }
                var newMode = mode.Clone(newModeId);
                await newMode.InsertToAndBindToScanDbAsync(newId ,db, cancel);
            }
            scan.FinalScanModeId = scanFinalModeId;
            await scan.UpdateDbAsync(db, cancel);

            return newScan;
        }

        public static async Task<Scan> CopyAndBindProtocolAsync(this Scan scan, Guid newId, Guid protocolId, int index, IDataContext db, CancellationToken cancel = default)
        {
            var newScan = await scan.CopyAsync(newId, db, cancel);

            await newScan.BindProtocolAsync(protocolId, index, db, cancel);
            return newScan;
        }
        #endregion

        #region Find

        public static IQueryable<ProtocolScan> FindByProtocolId(this ITable<ProtocolScan> table, Guid protocolId)
            => table.Where(ps => ps.ProtocolId == protocolId);
        public static Task<ProtocolScan[]> FindByProtocolIdAsync(this ITable<ProtocolScan> table, Guid protocolId, CancellationToken cancel = default)
            => table.FindByProtocolId(protocolId).ToArrayAsync(cancel);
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
        public static Task<int> DeleteDbAsync(this ScanMode scanMode, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(scanMode, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteDbAsync(this ScanScanMode scanScanMode, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(scanScanMode, null, null, null, null, TableOptions.NotSet, cancel);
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

        private static async Task DeleteScanModeAsync(Guid scanId, IQueryable<ScanMode> scanModesQuery, IDataContext db, CancellationToken cancel = default)
        {
            var scanContext = new ScanSchema.DataContext(db);
            var scanScanModes = scanContext.ScanScanModes.Where(ssm => ssm.ScanId == scanId);
            var filter =
                from scanScanMode in scanScanModes
                join scanMode in scanModesQuery on scanScanMode.ScanModeId equals scanMode.Id
                select new { scanScanMode, scanMode } ;

            await filter.DeleteAsync(cancel);
            //await scanModes.DeleteAsync(cancel);
        }

        public static async Task DeleteScanModeAsync(this Scan scan, Guid scanModeId, IDataContext db, CancellationToken cancel = default)
        {
            var scanContext = new ScanSchema.DataContext(db);
            var scanModes = scanContext.ScanModes.Where(s => s.Id == scanModeId);

            await DeleteScanModeAsync(scan.Id, scanModes, db, cancel);
        }
        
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

            var scanModes = scanContext.ScanModes;

            await DeleteScanModeAsync(scanId, scanModes, db, cancel);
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
