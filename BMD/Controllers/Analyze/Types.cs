using DataModel;
using DataModel.Types;

namespace BMD.Controllers.Analyze
{
    public record HttpAnalyze
    {
        public required Guid Id { get; init; }
        
        public required string Type { get; init; }

        public required Guid OperatorId { get; init; }
        public string? Result { get; init; }
        public HttpAnalyzeProcess? Process { get; init; }
    }
    public record HttpAnalyzeProcess
    {
        public DateTimeOffset? CreatedAt { get; set; }
        public DateTimeOffset? StartTime { get; set; }
        public DateTimeOffset? EndTime { get; set; }
        public DateTimeOffset? UpdateTime { get; set; }
        public string? Status { get; set; }
        public string? Description { get; set; }
    }

    public static class Types
    {
        public static IQueryable<HttpAnalyze> GetHttpAnalyze(this IQueryable<AnalysisSchema.Analysis> analysisQuery, BmdDb db)
        {
            var result =
                from analysis in analysisQuery
                join res in db.Analysis.AnalysisResults on analysis.Id equals res.Id into r
                from optionalRes in r.DefaultIfEmpty()
                join ap in db.Process.AnalysisProcesses on analysis.Id equals ap.AnalysisId into aps
                from analysisProcess in aps.DefaultIfEmpty()
                join proc in db.Process.Processes on analysisProcess.Id equals proc.Id into processes
                from process in processes.DefaultIfEmpty()
                select analysis.ToHttpAnalyze(analysisProcess == null ? null : analysisProcess.ToHttpAnalyzeProcess(process), optionalRes);
            return result;
        }

        public static HttpAnalyzeProcess ToHttpAnalyzeProcess(this ProcessSchema.AnalysisProcess analyzeProcess, ProcessSchema.Process process)
            => new HttpAnalyzeProcess
            {
                CreatedAt = process.CreatedAt,
                StartTime = process.StartTime,
                EndTime = process.EndTime,
                UpdateTime = process.UpdateTime,
                Status = process.Status,
                Description = process.Description,
            };

        public static HttpAnalyze ToHttpAnalyze(this AnalysisSchema.Analysis analysis, HttpAnalyzeProcess? analyzeProcess, AnalysisSchema.AnalysisResult? analysisResult)
        => new HttpAnalyze
        {
            Id = analysis.Id,
            Type = analysis.Type,
            OperatorId = analysis.OperatorId,
            Process = analyzeProcess,
            Result = analysisResult == null ? null : analysisResult.Result
        };

        public static AnalysisSchema.Analysis ToAnalyze(this HttpAnalyze analysis, HttpAnalyzeProcess? analyzeProcess, AnalysisSchema.AnalysisResult? analysisResult)
            => new AnalysisSchema.Analysis
            {
                Id = analysis.Id,
                Type = analysis.Type,
                OperatorId = analysis.OperatorId,
            };
    }
}
