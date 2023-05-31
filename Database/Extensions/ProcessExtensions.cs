using LinqToDB;

namespace DataModel
{
    public static partial class ProcessSchema
    {
        #region Inserts
        public static Task<int> InsertToDbAsync(this Process process, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(process, null, null, null, null, TableOptions.NotSet, cancel);

        public static Task<int> InsertToDbAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(analysisProcess, null, null, null, null, TableOptions.NotSet, cancel);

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

        public static Task<int> InsertToDbAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
            => db.InsertAsync(scanProcess, null, null, null, null, TableOptions.NotSet, cancel);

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
        #endregion

        #region Update Status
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

        public static async Task<int> UpdateStatusAsync(this AnalysisProcess analysisProcess, string status, IDataContext db, CancellationToken cancel = default)
        {
            var process = await analysisProcess.GetProcess(db, cancel);
            process.UpdateStatus(status);
            return await process.UpdateDbAsync(db, cancel);
        }

        public static async Task<int> UpdateStatusAsync(this ScanProcess scanProcess, string status, IDataContext db, CancellationToken cancel = default)
        {
            var process = await scanProcess.GetProcess(db, cancel);
            process.UpdateStatus(status);
            return await process.UpdateDbAsync(db, cancel);
        }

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

        private static async Task<int> EndAsync(this ScanProcess scanProcess, string status, IDataContext db, CancellationToken cancel = default)
        {
            var process = await scanProcess.GetProcess(db, cancel);
            return await process.EndAsync(status, db, cancel);
        }

        public static Task<int> SetCancelAsync(this Process process, IDataContext db, CancellationToken cancel = default)
            => process.EndAsync("Cancel", db, cancel);

        public static async Task<int> SetCancelAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await analysisProcess.GetProcess(db, cancel);
            return await process.SetCancelAsync(db, cancel);
        }
        
        public static async Task<int> SetCancelAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await scanProcess.GetProcess(db, cancel);
            return await process.SetCancelAsync(db, cancel);
        }
        
        public static Task<int> SetFinishedAsync(this Process process, IDataContext db, CancellationToken cancel = default)
            => process.EndAsync("Finished", db, cancel);

        public static async Task<int> SetFinishedAsync(this AnalysisProcess analysisProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await analysisProcess.GetProcess(db, cancel);
            return await process.SetFinishedAsync(db, cancel);
        }
        
        public static async Task<int> SetFinishedAsync(this ScanProcess scanProcess, IDataContext db, CancellationToken cancel = default)
        {
            var process = await scanProcess.GetProcess(db, cancel);
            return await process.SetFinishedAsync(db, cancel);
        }
        #endregion
    }
}
