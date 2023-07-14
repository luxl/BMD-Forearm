using LinqToDB;
using static DataModel.AnalysisSchema;
using static DataModel.ProcessSchema;

namespace DataModel
{
    public static partial class ProcessSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Process process, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(process, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(analysisProcess, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this StudyProcess studyProcess, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(studyProcess, null, null, null, null, TableOptions.NotSet, cancel);
        public static Task<int> InsertToDbAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scanProcess, null, null, null, null, TableOptions.NotSet, cancel);

        public static async Task InsertAndCreateProcessToDbAsync(this StudyProcess studyProcess, IDataContext db, CancellationToken cancel = default)
        {
            var proc = new Process
            {
                Id = studyProcess.Id,
                CreatedAt = DateTimeOffset.UtcNow,
                Status = "Created",
                Description = "AnalysisProcess",
            };

            await proc.InsertToDbAsync(db, cancel);
            await studyProcess.InsertToDbAsync(db, cancel);
        }

        public static async Task InsertAndCreateProcessToDbAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
        {
            var proc = new Process
            {
                Id = analysisProcess.Id,
                CreatedAt = DateTimeOffset.UtcNow,
                Status = "Created",
                Description = "AnalysisProcess",
            };

            await proc.InsertToDbAsync(db, cancel);
            await analysisProcess.InsertToDbAsync(db, cancel);
        }

        public static async Task InsertAndCreateProcessToDbAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
        {
            var proc = new Process
            {
                Id = scanProcess.Id,
                CreatedAt = DateTimeOffset.UtcNow,
                Status = "Created",
                Description = "ScanProcess",
            };

            await proc.InsertToDbAsync(db, cancel);
            await scanProcess.InsertToDbAsync(db, cancel);
        }
        #endregion

        #region Update
        public static Task<int> UpdateDbAsync(this Process process, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(process, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(analysisProcess, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> UpdateDbAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(scanProcess, null, null, null, null, TableOptions.NotSet, cancel);
        public static Task<int> UpdateDbAsync(this StudyProcess studyProcess, IDataContext db, CancellationToken cancel = default)
            => db.UpdateAsync(studyProcess, null, null, null, null, TableOptions.NotSet, cancel);

        #endregion

        #region Update Process Status
        private static void UpdateStatus(this Process process, string status)
        {
            process.Status = status;
            process.UpdateTime = DateTimeOffset.UtcNow;
        }

        public static Task<int> UpdateStatusAsync(this Process process, string status, IDataContext db, CancellationToken cancel = default)
        {
            process.UpdateStatus(status);
            return process.UpdateDbAsync(db, cancel);
        }

        public static async Task<int> UpdateStatusAsync(this AnalysisProcess analysisProcess, string status, IDataContext db, CancellationToken cancel = default)
        {
            var process = await analysisProcess.GetProcess(db, cancel);
            process.UpdateStatus(status);
            return await process.UpdateDbAsync(db, cancel);
        }
        public static async Task<int> UpdateStatusAsync(this StudyProcess studyProcess, string status, IDataContext db, CancellationToken cancel = default)
        {
            var process = await studyProcess.GetProcess(db, cancel);
            process.UpdateStatus(status);
            return await process.UpdateDbAsync(db, cancel);
        }
        public static async Task<int> UpdateStatusAsync(this ScanProcess scanProcess, string status, IDataContext db, CancellationToken cancel = default)
        {
            var process = await scanProcess.GetProcess(db, cancel);
            process.UpdateStatus(status);
            return await process.UpdateDbAsync(db, cancel);
        }
        #endregion
        #region End Process
        private static Task<int> EndAsync(this Process process, string status, IDataContext db, CancellationToken cancel = default)
        {
            process.Status = status;
            process.UpdateTime = DateTimeOffset.UtcNow;
            process.EndTime = DateTimeOffset.UtcNow;
            return process.UpdateDbAsync(db, cancel);
        }

        private static async Task<int> EndAsync(this AnalysisProcess analysisProcess, string status, IDataContext db, CancellationToken cancel = default)
        {
            var process = await analysisProcess.GetProcess(db, cancel);
            return await process.EndAsync(status, db, cancel);
        }
        public static async Task<int> EndAsync(this StudyProcess studyProcess, string status, IDataContext db, CancellationToken cancel = default)
        {
            var process = await studyProcess.GetProcess(db, cancel);
            return await process.EndAsync(status, db, cancel);
        }
        private static async Task<int> EndAsync(this ScanProcess scanProcess, string status, IDataContext db, CancellationToken cancel = default)
        {
            var process = await scanProcess.GetProcess(db, cancel);
            return await process.EndAsync(status, db, cancel);
        }
        #endregion
        #region Cancel Process
        public static Task<int> SetCancelAsync(this Process process, IDataContext db, CancellationToken cancel = default)
            => process.EndAsync("Cancel", db, cancel);

        public static async Task<int> SetCancelAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await analysisProcess.GetProcess(db, cancel);
            return await process.SetCancelAsync(db, cancel);
        }
        public static async Task<int> SetCancelAsync(this StudyProcess studyProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await studyProcess.GetProcess(db, cancel);
            return await process.SetCancelAsync(db, cancel);
        }
        public static async Task<int> SetCancelAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await scanProcess.GetProcess(db, cancel);
            return await process.SetCancelAsync(db, cancel);
        }
        #endregion
        #region Finish Process
        public static Task<int> SetFinishedAsync(this Process process, IDataContext db, CancellationToken cancel = default)
            => process.EndAsync("Finished", db, cancel);

        public static async Task<int> SetFinishedAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await analysisProcess.GetProcess(db, cancel);
            return await process.SetFinishedAsync(db, cancel);
        }
        public static async Task<int> SetFinishedAsync(this StudyProcess studyProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await studyProcess.GetProcess(db, cancel);
            return await process.SetFinishedAsync(db, cancel);
        }
        public static async Task<int> SetFinishedAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await scanProcess.GetProcess(db, cancel);
            return await process.SetFinishedAsync(db, cancel);
        }
        #endregion

        #region Get
        public static async Task<AnalysisProcess> GetAnalisisProcess(this AnalysisSchema.Analysis analysis, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            var process = await processContext.AnalysisProcesses.FindByAnalysisId(analysis.Id).SingleAsync(cancel);
            return process;
        }

        public static async Task<ScanProcess> GetScanProcess(this ScanSchema.Scan scan, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            var process = await processContext.ScanProcesses.FindByScanId(scan.Id).SingleAsync(cancel);
            return process;
        }

        public static async Task<StudyProcess> GetStudyProcess(this StudySchema.Study study, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            var process = await processContext.StudyProcesses.FindByStudyId(study.Id).SingleAsync(cancel);
            return process;
        }
        #endregion

        #region GetProcess
        public static async Task<Process> GetProcess(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            var process = await processContext.Processes.FindAsync(analysisProcess.Id, cancel) ?? throw new Exception($"Cannot find process with id {analysisProcess.Id}");
            return process;
        }

        public static async Task<Process> GetProcess(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            var process = await processContext.Processes.FindAsync(scanProcess.Id, cancel) ?? throw new Exception($"Cannot find process with id {scanProcess.Id}");
            return process;
        }
        public static async Task<Process> GetProcess(this StudyProcess studyProcess, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            var process = await processContext.Processes.FindAsync(studyProcess.Id, cancel) ?? throw new Exception($"Cannot find process with id {studyProcess.Id}");
            return process;
        }

        #endregion

        #region Find
        public static IQueryable<AnalysisProcess> FindByAnalysisId(this ITable<AnalysisProcess> table, Guid analysisId)
            => table.Where(ap => ap.AnalysisId == analysisId);
        public static Task<AnalysisProcess[]> FindByAnalysisIdAsync(this ITable<AnalysisProcess> table, Guid analysisId, CancellationToken cancel = default)
            => table.Where(ap => ap.AnalysisId == analysisId).ToArrayAsync(cancel);

        public static IQueryable<ScanProcess> FindByScanId(this ITable<ScanProcess> table, Guid scanId)
            => table.Where(sp => sp.ScanId == scanId);
        public static Task<ScanProcess[]> FindByScanIdAsync(this ITable<ScanProcess> table, Guid scanId, CancellationToken cancel = default)
            => table.Where(sp => sp.ScanId == scanId).ToArrayAsync(cancel);

        public static IQueryable<StudyProcess> FindByStudyId(this ITable<StudyProcess> table, Guid studyId)
            => table.Where(sp => sp.StudyId == studyId);
        public static Task<StudyProcess[]> FindByStudyIdAsync(this ITable<StudyProcess> table, Guid studyId, CancellationToken cancel = default)
            => table.Where(sp => sp.StudyId == studyId).ToArrayAsync(cancel);

        #endregion

        #region InitProcess
        public static async Task<ProcessSchema.AnalysisProcess> InitProcess(this AnalysisSchema.Analysis analysis, IDataContext db, CancellationToken cancel = default)
        {
            var analysisProcess = new AnalysisProcess { AnalysisId = analysis.Id , Id = Guid.NewGuid() };
            await analysisProcess.InsertAndCreateProcessToDbAsync(db, cancel);
            return analysisProcess;
        }
        public static async Task<ProcessSchema.ScanProcess> InitProcess(this ScanSchema.Scan scan, double startProsition, IDataContext db, CancellationToken cancel = default)
        {
            var scanProcess = new ScanProcess { ScanId = scan.Id, Id = Guid.NewGuid() , StartProsition = startProsition };
            await scanProcess.InsertAndCreateProcessToDbAsync(db, cancel);
            return scanProcess;
        }

        public static async Task<StudyProcess> InitProcess(this StudySchema.Study study, IDataContext db, CancellationToken cancel = default)
        {
            var studyProcess = new StudyProcess { StudyId = study.Id, Id = Guid.NewGuid() };
            await studyProcess.InsertAndCreateProcessToDbAsync(db, cancel);
            return studyProcess;
        }
        #endregion

        #region Delete
        #region Process
        public static Task<int> DeleteDbAsync(this Process process, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(process, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByIdAsync(this ITable<Process> table, Guid processId, CancellationToken cancel = default)
            => table.Where(p => p.Id == processId).DeleteAsync(cancel);
        #endregion

        #region StudyProcess
        public static Task<int> DeleteDbAsync(this StudyProcess studyProcess, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(studyProcess, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByProcessIdAsync(this ITable<StudyProcess> table, Guid processId, CancellationToken cancel = default)
            => table.Where(p => p.Id == processId).DeleteAsync(cancel);

        public static Task<int> DeleteByStudyIdAsync(this ITable<StudyProcess> table, Guid studyId, CancellationToken cancel = default)
            => table.Where(p => p.StudyId == studyId).DeleteAsync(cancel);

        public static async Task FullDeleteDbAsync(this StudyProcess scanProcess, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            await scanProcess.DeleteDbAsync(db, cancel);
            await processContext.Processes.DeleteByIdAsync(scanProcess.Id, cancel);
        }

        public static async Task FullDeleteByProcessIdAsync(this ITable<StudyProcess> table, Guid processId, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            await table.DeleteByProcessIdAsync(processId, cancel);
            await processContext.Processes.DeleteByIdAsync(processId, cancel);
        }

        public static async Task FullDeleteByStudyIdAsync(this ITable<StudyProcess> table, Guid studyId, IDataContext db, CancellationToken cancel = default)
        {
            Guid? trySid = await table.Where(sp => sp.StudyId == studyId).Select(ap => ap.Id).SingleOrDefaultAsync(cancel);

            if (trySid != null)
            {
                var processContext = new ProcessSchema.DataContext(db);
                var sid = trySid.Value;
                await table.DeleteByStudyIdAsync(studyId, cancel);
                await processContext.Processes.DeleteByIdAsync(sid, cancel);
            }
        }
        #endregion

        #region AnalysisProcess
        public static Task<int> DeleteDbAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(analysisProcess, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByProcessIdAsync(this ITable<AnalysisProcess> table, Guid processId, CancellationToken cancel = default)
            => table.Where(p => p.Id == processId).DeleteAsync(cancel);
        public static Task<int> DeleteByAnalysisIdAsync(this ITable<AnalysisProcess> table, Guid analysisId, CancellationToken cancel = default)
            => table.Where(p => p.AnalysisId == analysisId).DeleteAsync(cancel);

        public static async Task FullDeleteDbAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            await analysisProcess.DeleteDbAsync(db, cancel);
            await processContext.Processes.DeleteByIdAsync(analysisProcess.Id, cancel);
        }

        public static async Task FullDeleteByProcessIdAsync(this ITable<AnalysisProcess> table, Guid processId, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(table.DataContext);
            await table.DeleteByProcessIdAsync(processId, cancel);
            await processContext.Processes.DeleteByIdAsync(processId, cancel);
        }

        public static async Task FullDeleteByAnalysisIdAsync(this ITable<AnalysisProcess> table, Guid analysisId, CancellationToken cancel = default)
        {
            Guid? trypid = await table.Where(ap => ap.AnalysisId == analysisId).Select(ap => ap.Id).SingleOrDefaultAsync(cancel);
            if(trypid != null)
            {
                var processContext = new ProcessSchema.DataContext(table.DataContext);
                var pid = trypid.Value;
                await table.DeleteByAnalysisIdAsync(analysisId, cancel);
                await processContext.Processes.DeleteByIdAsync(pid, cancel);
            }

        }
        #endregion

        #region ScanProcess
        public static Task<int> DeleteDbAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
            => db.DeleteAsync(scanProcess, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> DeleteByProcessIdAsync(this ITable<ScanProcess> table, Guid processId, CancellationToken cancel = default)
            => table.Where(p => p.Id == processId).DeleteAsync(cancel);

        public static Task<int> DeleteByScanIdAsync(this ITable<ScanProcess> table, Guid scanId, CancellationToken cancel = default)
            => table.Where(p => p.ScanId == scanId).DeleteAsync(cancel);

        public static async Task FullDeleteDbAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            await scanProcess.DeleteDbAsync(db, cancel);
            await processContext.Processes.DeleteByIdAsync(scanProcess.Id, cancel);
        }

        public static async Task FullDeleteByProcessIdAsync(this ITable<ScanProcess> table, Guid processId, IDataContext db, CancellationToken cancel = default)
        {
            var processContext = new ProcessSchema.DataContext(db);
            await table.DeleteByProcessIdAsync(processId, cancel);
            await processContext.Processes.DeleteByIdAsync(processId, cancel);
        }

        public static async Task FullDeleteByScanIdAsync(this ITable<ScanProcess> table, Guid scanId, IDataContext db, CancellationToken cancel = default)
        {
            Guid? trySid = await table.Where(sp => sp.ScanId == scanId).Select(ap => ap.Id).SingleOrDefaultAsync(cancel);

            if(trySid != null)
            {
                var processContext = new ProcessSchema.DataContext(db);
                var sid = trySid.Value;
                await table.DeleteByScanIdAsync(scanId, cancel);
                await processContext.Processes.DeleteByIdAsync(sid, cancel);
            }


        }
        #endregion
        #endregion
    }
}
