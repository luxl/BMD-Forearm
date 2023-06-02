using LinqToDB;

namespace DataModel
{
    public static partial class AnalysisSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this ScanAnalysis scanAnalysis, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scanAnalysis, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this AnalysisResult analysisResult, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(analysisResult, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this Analysis analysis, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(analysis, null, null, null, null, TableOptions.NotSet, cancel);

        public static async Task BindScanAsync(Guid analysisId, Guid scanId, IDataContext db, CancellationToken cancel = default)
        {
            var scanAnalysis = new ScanAnalysis
            {
                AnalysisId = analysisId,
                ScanId = scanId
            };
            await scanAnalysis.InsertToDbAsync(db, cancel);
        }
        public static async Task BindScanAsync(Analysis analysis, Guid scanId, IDataContext db, CancellationToken cancel = default)
        {
            await BindScanAsync(analysis.Id, scanId, db, cancel);
        }

        public static async Task InsertToDbAndBindScanAsync(this Analysis analysis, Guid scanId, IDataContext db, CancellationToken cancel = default)
        {

            await analysis.InsertToDbAsync(db, cancel);
            await BindScanAsync(analysis.Id, scanId, db, cancel);
        }
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this ScanAnalysis scanAnalysis, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scanAnalysis, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this AnalysisResult analysisResult, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(analysisResult, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this Analysis analysis, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(analysis, null, null, null, null, TableOptions.NotSet, cancel);
        #endregion

        #region Save Results
        public static Task<int> SaveResultAsync(this Analysis analysis, string resultJson, IDataContext db, CancellationToken cancel = default)
        {
            var analysisResult = new AnalysisResult
            {
                Id = analysis.Id,
                Result = resultJson
            };

            return analysisResult.InsertToDbAsync(db, cancel);
        }

        public static Task<int> SaveResultAsync(Guid analysisId, string resultJson, IDataContext db, CancellationToken cancel = default)
        {
            var analysisResult = new AnalysisResult
            {
                Id = analysisId,
                Result = resultJson
            };

            return analysisResult.InsertToDbAsync(db, cancel);
        }

        /*        public static Task<int> SaveResultAsync(ITable<AnalysisResult> table, Guid analysisId, string resultJson, CancellationToken cancel = default)
                {


                    return table.InsertAsync(
                        new AnalysisResult
                        {
                            Id = analysisId,
                            Result = resultJson
                        },
                        cancel
                        ) ;
                }*/
        #endregion

        #region Find
        public static Task<ScanAnalysis[]> FindByScanIdAsync(this ITable<ScanAnalysis> table, Guid scanId, CancellationToken cancel = default)
            => table.Where(sa => sa.ScanId == scanId).ToArrayAsync(cancel);
        #endregion

        #region Delete
        #region ScanAnalysis
        public static Task<int> DeleteDbAsync(this ScanAnalysis scanAnalysis, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(scanAnalysis, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByAnalysisIdAsync(this ITable<ScanAnalysis> table, Guid analysisId, CancellationToken cancel = default)
            => table.Where(sa => sa.AnalysisId == analysisId).DeleteAsync(cancel);

        public static Task<int> DeleteByScanIdAsync(this ITable<ScanAnalysis> table, Guid scanId, CancellationToken cancel = default)
            => table.Where(sa => sa.ScanId == scanId).DeleteAsync(cancel);
        #endregion

        #region AnalysisResult
        public static Task<int> DeleteDbAsync(this AnalysisResult analysisResult, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(analysisResult, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<AnalysisResult> table, Guid analysisId, CancellationToken cancel = default)
            => table.Where(a => a.Id == analysisId).DeleteAsync(cancel);
        #endregion
        
        #region Analysis
        public static Task<int> DeleteDbAsync(this Analysis analysis, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(analysis, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<Analysis> table, Guid analysisId, CancellationToken cancel = default)
            => table.Where(a => a.Id == analysisId).DeleteAsync(cancel);

        private static async Task AnalysisDeleteRelatedAsync(Guid analysisId, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            await processContext.AnalysisProcesses.FullDeleteByAnalysisIdAsync(analysisId, db, cancel);
            var analysisContext = new AnalysisSchema.DataContext(db);
            await analysisContext.AnalysisResults.DeleteByIdAsync(analysisId, cancel);
            await analysisContext.ScanAnalyses.DeleteByAnalysisIdAsync(analysisId, cancel);
        }

        public static async Task FullDeleteDbAsync(this Analysis analysis, IDataContext db, CancellationToken cancel = default)
        {
            await AnalysisDeleteRelatedAsync(analysis.Id, db, cancel);
            await analysis.DeleteDbAsync(db, cancel);
        }

        public static async Task FullDeleteByAnalysisIdAsync(this ITable<Analysis> table, Guid analysisId, IDataContext db, CancellationToken cancel = default)
        {
            await AnalysisDeleteRelatedAsync(analysisId, db, cancel);
            await table.DeleteByIdAsync(analysisId, cancel);
        }
 
        #endregion
        #endregion
    }
}
