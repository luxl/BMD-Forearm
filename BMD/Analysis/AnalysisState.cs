using BMD.Analysis.AnalysisType;
using BMD.SignalRHub;
using JsonSubTypes;
using MessagePack;

namespace BMD.Analysis;

[SignalRSubject("analysis-state")]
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
[Newtonsoft.Json.JsonConverter(typeof(JsonSubtypes), "Kind")]
[JsonSubtypes.KnownSubType(typeof(FullAysBusyState), AysStateKindTypes.FullAysBusy)]
[JsonSubtypes.KnownSubType(typeof(FullAysSuccessState), AysStateKindTypes.FullAysOk)]
[JsonSubtypes.KnownSubType(typeof(FullAysFailState), AysStateKindTypes.FullAysFail)]
[JsonSubtypes.KnownSubType(typeof(RoiOnlyAysBusyState), AysStateKindTypes.RoiAysBusy)]
[JsonSubtypes.KnownSubType(typeof(RoiOnlyAysSuccessState), AysStateKindTypes.RoiAysOk)]
[JsonSubtypes.KnownSubType(typeof(RoiOnlyAysFailState), AysStateKindTypes.RoiAysFail)]
[JsonSubtypes.KnownSubType(typeof(BmdParamsOnlyAysBusyState), AysStateKindTypes.ParamsAysBusy)]
[JsonSubtypes.KnownSubType(typeof(BmdParamsOnlyAysSucceedState), AysStateKindTypes.ParamsAysOk)]
[JsonSubtypes.KnownSubType(typeof(BmdParamsOnlyAysFailState), AysStateKindTypes.ParamsAysFail)]
public interface IAnalysisState
{
    string Kind { get; init; }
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
                BmdParamsOnlyAysSucceedState => true,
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
public record AnalysisState : IAnalysisState
{
    public string Kind { get; init; } = "base-ays-state";
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
}

[SignalRSubject("analysis-state")]
public record FullAysBusyState : IAnalysisState
{
    public new string Kind { get; init; } = AysStateKindTypes.FullAysBusy;
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }

    // public new string Kind => "full-ays-busy";
    public ImageMask? ImageMask { get; init; }
    public IImageRoi? ImageRoi { get; init; }
    public string[]? IgnoredSpines { get; init; }
}

[SignalRSubject("analysis-state")]
public record FullAysSuccessState : IAnalysisState
{
    public new string Kind { get; init; } = AysStateKindTypes.FullAysOk;
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }

    // public new string Kind => "full-ays-ok";
    public ImageMask? ImageMask { get; init; }
    public IImageRoi? ImageRoi { get; init; }
    public IAnalysisResult? AnalysisResult { get; init; }
    public string[]? IgnoredSpines { get; init; }
}

[SignalRSubject("analysis-state")]
public record FullAysFailState : IAnalysisState
{
    public string Kind { get; init; } = AysStateKindTypes.FullAysFail;
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }

    // public new string Kind => "full-ays-fail";
    public string? ErrMsg { get; init; }
}

[SignalRSubject("analysis-state")]
public record RoiOnlyAysBusyState : IAnalysisState
{
    public new string Kind { get; init; } = AysStateKindTypes.RoiAysBusy;
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
}

[SignalRSubject("analysis-state")]
public record RoiOnlyAysSuccessState : IAnalysisState
{
    public new string Kind { get; init; } = AysStateKindTypes.RoiAysOk;
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
    public ImageMask? ImageMask { get; init; }
    public IImageRoi? ImageRoi { get; init; }
}

[SignalRSubject("analysis-state")]
public record RoiOnlyAysFailState : IAnalysisState
{
    public new string Kind { get; init; } = AysStateKindTypes.RoiAysFail;
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
    public string? ErrMsg { get; init; }
}

[SignalRSubject("analysis-state")]
public record BmdParamsOnlyAysBusyState : IAnalysisState
{
    public new string Kind { get; init; } = AysStateKindTypes.ParamsAysBusy;
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
    public ImageMask? ImageMask { get; init; }
    public IImageRoi? ImageRoi { get; init; }
    public string[]? IgnoredSpines { get; init; }
}

[SignalRSubject("analysis-state")]
public record BmdParamsOnlyAysSucceedState : IAnalysisState
{
    public new string Kind { get; init; } = AysStateKindTypes.ParamsAysOk;
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
    public ImageMask? ImageMask { get; init; }
    public IImageRoi? ImageRoi { get; init; }
    public IAnalysisResult? AnalysisResult { get; init; }
    public string[]? IgnoredSpines { get; init; }
}

[SignalRSubject("analysis-state")]
public record BmdParamsOnlyAysFailState : IAnalysisState
{
    public new string Kind { get; init; } = AysStateKindTypes.ParamsAysFail;
    public Guid ScanId { get; init; }
    public Guid AnalysisId { get; init; }
    public DateTime AnalysisDate { get; init; }
    public ImageMask? ImageMask { get; init; }
    public IImageRoi? ImageRoi { get; init; }
    public string? ErrMsg { get; init; }
}