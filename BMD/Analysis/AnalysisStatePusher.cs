using System.Reactive.Linq;
using BMD.Analysis.AnalysisType;
using BMD.SignalRHub;
using MessagePack;

namespace BMD.Analysis;

record FullAysBusyStateResp<T> : FullAysBusyState where T: IImageRoi
{
    [SerializationConstructor]
    public FullAysBusyStateResp (FullAysBusyState state, T roi)
    {
        AnalysisId = state.AnalysisId;
        ScanId = state.ScanId;
        AnalysisDate = state.AnalysisDate;
        ImageMask = state.ImageMask;
        ImageRoi = roi;
    }
    public new T? ImageRoi { get; init; }
}

record FullAysSucceedStateResp<T1, T2> : FullAysSuccessState 
    where T1 : IImageRoi 
    where T2 : AnalysisResult
{
    [SerializationConstructor]
    public FullAysSucceedStateResp(FullAysSuccessState state, T1 roi, T2 result)
    {
        AnalysisId = state.AnalysisId;
        ScanId = state.ScanId;
        AnalysisDate = state.AnalysisDate;
        ImageMask = state.ImageMask;
        ImageRoi = roi;
        AnalysisResult = result;
    }
    
    public new T1? ImageRoi { get; init; }
    public new T2? AnalysisResult { get; init; }
}

public class AnalysisStatePusher
{
    private readonly EventNotificator _notificator;
    private readonly AnalysisScheduler _analysisScheduler;
    private readonly ILogger<AnalysisStatePusher> _logger;
    private readonly IServiceProvider _serviceProvider;

    public AnalysisStatePusher(EventNotificator notificator, AnalysisScheduler analysisScheduler, ILogger<AnalysisStatePusher> logger, IServiceProvider serviceProvider)
    {
        _notificator = notificator;
        _analysisScheduler = analysisScheduler;
        _logger = logger;
        _serviceProvider = serviceProvider;

        var x = Observable
            .Interval(TimeSpan.FromMilliseconds(500))
            .CombineLatest(_analysisScheduler.AnalysisStateStream)
            .Select((tuple => tuple.Second));
        _analysisScheduler.AnalysisStateStream.Subscribe(async state =>
        {
            try
            {
                // 
                await DispatchState(state);
            }
            catch (Exception e)
            {
                var ee = new Exception("send analysis state error", e);
                _logger.LogError(e.Message);
            }
        });
    }

    private async Task DispatchState(IAnalysisState state)
    {
        await _notificator.Notify(state);
        return;
        // switch (state)
        // {
        //     case FullAysBusyState s :
        //         
        //         await _notificator.Notify(s); break;
        //     case FullAysSuccessState s : await _notificator.Notify(s); break;
        //     case FullAysFailState s : await _notificator.Notify(s); break;
        //     case BmdParamsOnlyAysBusyState s : await _notificator.Notify(s); break;
        //     case BmdParamsOnlyAysSucceedState s : await _notificator.Notify(s); break;
        //     case BmdParamsOnlyAysFailState s : await _notificator.Notify(s); break;
        //     case RoiOnlyAysBusyState s : await _notificator.Notify(s); break;
        //     case RoiOnlyAysSuccessState s : await _notificator.Notify(s); break;
        //     case RoiOnlyAysFailState s : await _notificator.Notify(s); break;
        //     default:
        //         _logger.LogWarning("unable to push analysis state, unknown analysis state");
        //         break;
        // }
    }
}