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

        public static Task<int> InsertToDbAndBindScanAsync(this Analysis analysis, Guid scanId, IDataContext db, CancellationToken cancel = default)
        {
            var scanAnalysis = new ScanAnalysis
            {
                AnalysisId = analysis.Id,
                ScanId = scanId
            };

            analysis.ScanAnalysis = scanAnalysis;

            return analysis.InsertToDbAsync(db, cancel);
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
    }
}
