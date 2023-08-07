using BMD.SignalRHub;
using MessagePack;

namespace BMD.Analysis;

[Union(0, typeof(AnalysisState))]
[Union(1, typeof(FullAysBusyState))]
[Union(2, typeof(FullAysSuccessState))]
[Union(3, typeof(FullAysFailState))]
[Union(4, typeof(RoiOnlyAysBusyState))]
[Union(5, typeof(RoiOnlyAysSuccessState))]
[Union(6, typeof(RoiOnlyAysFailState))]
[Union(7, typeof(BmdParamsOnlyAysBusyState))]
[Union(8, typeof(BmdParamsOnlyAysSucceedState))]
[Union(9, typeof(BmdParamsOnlyAysFailState))]
[SignalRSubject("analysis-state")]
public interface IAnalysisState
{
    string Kind { get; init; }
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
}

[SignalRSubject("analysis-state")]
public record AnalysisState : IAnalysisState
{
    public string Kind { get; init; } = "base-ays-state";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }

    // public bool IsBusy()
    // {
    //     return this switch
    //     {
    //         FullAysBusyState or RoiOnlyAysBusyState or BmdParamsOnlyAysBusyState => true,
    //         _ => false
    //     };
    // }

    // public bool IsDone()
    // {
    //     return this switch
    //     {
    //         FullAysSuccessState or
    //         RoiOnlyAysSuccessState or
    //         BmdParamsOnlyAysSucceedState or
    //         FullAysFailState or
    //         RoiOnlyAysFailState or
    //         BmdParamsOnlyAysFailState => true,
    //         _ => false
    //     };
    // }
    //
    // public bool IsSucceed()
    // {
    //     return this switch
    //     {
    //         FullAysSuccessState or
    //         RoiOnlyAysSuccessState or
    //         BmdParamsOnlyAysSucceedState  => true,
    //         _ => false
    //     };
    // }
    //
    // public bool IsFailed()
    // {
    //     return this switch
    //     {
    //         FullAysFailState or
    //         RoiOnlyAysFailState or
    //         BmdParamsOnlyAysFailState => true,
    //         _ => false
    //     };
    // }
}

[SignalRSubject("analysis-state")]
public record FullAysBusyState : IAnalysisState
{
    public new string Kind { get; init; } = "full-ays-busy";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }

    // public new string Kind => "full-ays-busy";
    public ImageMask? ImageMask { get; init; }
    public IImageRoi? ImageRoi { get; init; }
}

[SignalRSubject("analysis-state")]
public record FullAysSuccessState : IAnalysisState
{
    public new  string Kind { get; init; } = "full-ays-ok";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }

    // public new string Kind => "full-ays-ok";
    public ImageMask? ImageMask { get; init; }
    public IImageRoi? ImageRoi { get; init; }
    public IAnalysisResult? AnalysisResult { get; init; }
}

[SignalRSubject("analysis-state")]
public record FullAysFailState : IAnalysisState
{
    public new string Kind { get; init; } = "full-ays-fail";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }

    // public new string Kind => "full-ays-fail";
    public string? ErrMsg { get; init; }
}

[SignalRSubject("analysis-state")]
public record RoiOnlyAysBusyState : IAnalysisState
{
    public new string Kind { get; init; } = "roi-ays-busy";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
}

[SignalRSubject("analysis-state")]
public record RoiOnlyAysSuccessState : IAnalysisState
{
    public new string Kind { get; init; } = "roi-ays-ok";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
    public ImageMask? ImageMask { get; init; }
    public IImageRoi? ImageRoi { get; init; }
}

[SignalRSubject("analysis-state")]
public record RoiOnlyAysFailState : IAnalysisState
{
    public new string Kind { get; init; } = "roi-ays-fail";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
    public string? ErrMsg { get; init; }
}

[SignalRSubject("analysis-state")]
public record BmdParamsOnlyAysBusyState : IAnalysisState
{
    public new string Kind { get; init; } = "params-ays-busy";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
}

[SignalRSubject("analysis-state")]
public record BmdParamsOnlyAysSucceedState : IAnalysisState
{
    public new string Kind { get; init; } = "params-ays-ok";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
    public IAnalysisResult? AnalysisResult { get; init; }
}

[SignalRSubject("analysis-state")]
public record BmdParamsOnlyAysFailState : IAnalysisState
{
    public new string Kind { get; init; } = "params-ays-fail";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
    public string? ErrMsg { get; init; }
}