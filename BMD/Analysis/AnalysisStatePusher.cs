using System.Reactive.Linq;
using BMD.SignalRHub;

namespace BMD.Analysis;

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
                _logger.LogInformation(AnalysisState.Kind);
                // 
                await DispatchState(state);
            }
            catch (Exception e)
            {
                _logger.LogError("send server analysis state error: {E}", e.Message);
            }
        });
    }

    private async Task DispatchState(AnalysisState state)
    {
        switch (state)
        {
            case FullAysBusyState s : await _notificator.Notify(s); break;
            case FullAysSuccessState s : await _notificator.Notify(s); break;
            case FullAysFailState s : await _notificator.Notify(s); break;
            case BmdParamsOnlyAysBusyState s : await _notificator.Notify(s); break;
            case BmdParamsOnlyAysSucceedState s : await _notificator.Notify(s); break;
            case BmdParamsOnlyAysFailState s : await _notificator.Notify(s); break;
            case RoiOnlyAysBusyState s : await _notificator.Notify(s); break;
            case RoiOnlyAysSuccessState s : await _notificator.Notify(s); break;
            case RoiOnlyAysFailState s : await _notificator.Notify(s); break;
            default:
                _logger.LogWarning("unable to push analysis state, unknown analysis state");
                break;
        }
    }
}