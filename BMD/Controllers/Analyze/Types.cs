using DataModel;
using DataModel.Types;

namespace BMD.Controllers.Analyze
{
    public record HttpAnalyze
    {
        public required Guid Id { get; init; }
        
        public required string Type { get; init; }

        //public required AnalyzeType Type { get; init; }
        public string? Result { get; init; }
    }

    public static class Types
    {
        public static HttpAnalyze ToHttpAnalyze(this AnalysisSchema.Analysis analysis, AnalysisSchema.AnalysisResult? analysisResult)
        => new HttpAnalyze
        {
            Id = analysis.Id,
            Type = analysis.Type,
            Result = analysisResult == null ? null : analysisResult.Result
        };
    }
}
