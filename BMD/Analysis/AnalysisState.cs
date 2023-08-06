using BMD.SignalRHub;
using MessagePack;

namespace BMD.Analysis;

[SignalRSubject("analysis-state")]
public record AnalysisState
{
    public readonly string Kind = "base-ays-state";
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

public record FullAysBusyState : AnalysisState
{
    public new readonly string Kind = "full-ays-busy";

    // public new string Kind => "full-ays-busy";
    public ImageMaskAndRoi? ImageMaskAndRoi { get; init; }
}

public record FullAysSuccessState : AnalysisState
{
    public new readonly string Kind = "full-ays-ok";

    // public new string Kind => "full-ays-ok";
    public ImageMaskAndRoi? ImageMaskAndRoi { get; init; }
    public AnalysisResult? AnalysisResult { get; init; }
}

public record FullAysFailState : AnalysisState
{
    public new readonly string Kind = "full-ays-fail";

    // public new string Kind => "full-ays-fail";
    public string? ErrMsg { get; init; }
}

public record RoiOnlyAysBusyState : AnalysisState
{
    public readonly new string Kind = "roi-ays-busy";
}

public record RoiOnlyAysSuccessState : AnalysisState
{
    public readonly new string Kind = "roi-ays-ok";
    public ImageMaskAndRoi? ImageMaskAndRoi { get; init; }
}

public record RoiOnlyAysFailState : AnalysisState
{
    public readonly new string Kind = "roi-ays-fail";
    public string? ErrMsg { get; init; }
}

public record BmdParamsOnlyAysBusyState : AnalysisState
{
    public readonly new string Kind = "params-ays-busy";
}

public record BmdParamsOnlyAysSucceedState : AnalysisState
{
    public readonly new string Kind = "params-ays-ok";
    public AnalysisResult? AnalysisResult { get; init; }
}

public record BmdParamsOnlyAysFailState : AnalysisState
{
    public readonly new string Kind = "params-ays-fail";
    public string? ErrMsg { get; init; }
}