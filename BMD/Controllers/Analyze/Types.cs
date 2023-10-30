using DataModel;
using DataModel.Types;
using LinqToDB;
using Newtonsoft.Json.Linq;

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

    public record SubHttpPatientAnalyzeHistory
    {
        public required DateTimeOffset ScanTime { get; init; }
        public required string Type { get; init; }
        public string? Result { get; init; }
    }

    public record HttpPatientAnalyzeHistory
    {
        public required DateTimeOffset PatientBirthday { get; init; }
        public required SubHttpPatientAnalyzeHistory[] AnalyzeResults { get; init; }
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

    public record HttpScanAnalyzeResult
    {
        public Guid ScanId { get; set; }
        public string ScanType { get; set; }
        public string Result { get; set; } 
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

        public static async Task<HttpPatientAnalyzeHistory> GetHttpPatientAnalyzeHistory(this ITable<PatientSchema.Patient> patientTable, Guid patientId, BmdDb db, CancellationToken cancel)
        {
            var result = await(
                from patient in patientTable
                where patient.Id == patientId
                join study in db.Study.Studies on patient.Id equals study.PatientId
                join studyProtocol in db.Protocol.StudyProtocols on study.Id equals studyProtocol.StudyId
                join protocolScan in db.Scan.ProtocolScans on studyProtocol.ProtocolId equals protocolScan.ProtocolId
                join scanAnalyses in db.Analysis.ScanAnalyses on protocolScan.ScanId equals scanAnalyses.ScanId
                join scan in db.Scan.Scans on scanAnalyses.ScanId equals scan.Id
                join scanProcess in db.Process.ScanProcesses on scan.Id equals scanProcess.ScanId
                join process in db.Process.Processes on scanProcess.Id equals process.Id
                join analyzeResult in db.Analysis.AnalysisResults on scanAnalyses.AnalysisId equals analyzeResult.Id
                select new SubHttpPatientAnalyzeHistory
                {
                    Type = scan.ScanType,
                    ScanTime = process.StartTime.Value,
                    Result = analyzeResult.Result
                }).ToArrayAsync(cancel);

            var patientBirthday = await (
                from patient in patientTable
                where patient.Id == patientId
                select patient.Birthday).SingleAsync(cancel);

            return new HttpPatientAnalyzeHistory { 
                PatientBirthday = patientBirthday,
                AnalyzeResults = result
            };
        }

        public static async Task<HttpScanAnalyzeResult[]> GetHttpStudyAnalyzeResults(this ITable<StudySchema.Study> studyTable, Guid studyId, BmdDb db, CancellationToken cancel)
        {
            var result = await (
                from study in db.Study.Studies
                where study.Id == studyId
                join studyProtocol in db.Protocol.StudyProtocols on study.Id equals studyProtocol.StudyId
                join protocolScan in db.Scan.ProtocolScans on studyProtocol.ProtocolId equals protocolScan.ProtocolId
                join scanAnalyses in db.Analysis.ScanAnalyses on protocolScan.ScanId equals scanAnalyses.ScanId
                join scan in db.Scan.Scans on scanAnalyses.ScanId equals scan.Id
                join analyzeResult in db.Analysis.AnalysisResults on scanAnalyses.AnalysisId equals analyzeResult.Id
                select new HttpScanAnalyzeResult
                {
                    ScanId = scan.Id,
                    ScanType = scan.ScanType,
                    Result = analyzeResult.Result
                }).ToArrayAsync(cancel);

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
