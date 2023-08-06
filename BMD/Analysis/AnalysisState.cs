using BMD.SignalRHub;
using MessagePack;

namespace BMD.Analysis;

[SignalRSubject("analysis-state")]
public record AnalysisState
{
    public string Kind { get; init; } = "base-ays-state";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }

    public bool IsBusy()
    {
        return this switch
        {
            FullAysBusyState or RoiOnlyAysBusyState or BmdParamsOnlyAysBusyState => true,
            _ => false
        };
    }

    public bool IsDone()
    {
        return this switch
        {
            FullAysSuccessState or
            RoiOnlyAysSuccessState or
            BmdParamsOnlyAysSucceedState or
            FullAysFailState or
            RoiOnlyAysFailState or
            BmdParamsOnlyAysFailState => true,
            _ => false
        };
    }

    public bool IsSucceed()
    {
        return this switch
        {
            FullAysSuccessState or
            RoiOnlyAysSuccessState or
            BmdParamsOnlyAysSucceedState  => true,
            _ => false
        };
    }
    
    public bool IsFailed()
    {
        return this switch
        {
            FullAysFailState or
            RoiOnlyAysFailState or
            BmdParamsOnlyAysFailState => true,
            _ => false
        };
    }
}

[SignalRSubject("analysis-state")]
public record FullAysBusyState : AnalysisState
{
    public new string Kind { get; init; } = "full-ays-busy";

    // public new string Kind => "full-ays-busy";
    public ImageMaskAndRoi? ImageMaskAndRoi { get; init; }
}

[SignalRSubject("analysis-state")]
public record FullAysSuccessState : AnalysisState
{
    public new  string Kind { get; init; } = "full-ays-ok";

    // public new string Kind => "full-ays-ok";
    public ImageMaskAndRoi? ImageMaskAndRoi { get; init; }
    public AnalysisResult? AnalysisResult { get; init; }
}

[SignalRSubject("analysis-state")]
public record FullAysFailState : AnalysisState
{
    public new string Kind { get; init; } = "full-ays-fail";

    // public new string Kind => "full-ays-fail";
    public string? ErrMsg { get; init; }
}

[SignalRSubject("analysis-state")]
public record RoiOnlyAysBusyState : AnalysisState
{
    public new string Kind { get; init; } = "roi-ays-busy";
}

public record RoiOnlyAysSuccessState : AnalysisState
{
    public new string Kind { get; init; } = "roi-ays-ok";
    public ImageMaskAndRoi? ImageMaskAndRoi { get; init; }
}

[SignalRSubject("analysis-state")]
public record RoiOnlyAysFailState : AnalysisState
{
    public new string Kind { get; init; } = "roi-ays-fail";
    public string? ErrMsg { get; init; }
}

[SignalRSubject("analysis-state")]
public record BmdParamsOnlyAysBusyState : AnalysisState
{
    public new string Kind { get; init; } = "params-ays-busy";
}

[SignalRSubject("analysis-state")]
public record BmdParamsOnlyAysSucceedState : AnalysisState
{
    public new string Kind { get; init; } = "params-ays-ok";
    public AnalysisResult? AnalysisResult { get; init; }
}

[SignalRSubject("analysis-state")]
public record BmdParamsOnlyAysFailState : AnalysisState
{
    public new string Kind { get; init; } = "params-ays-fail";
    public string? ErrMsg { get; init; }
}