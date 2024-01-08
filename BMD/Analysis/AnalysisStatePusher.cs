using BMD.SignalRHub;
using System.Reactive.Linq;

namespace BMD.Analysis;

public class AnalysisStatePusher
{
    private readonly EventNotificator _notificator;
    private readonly AnalysisScheduler _analysisScheduler;
    private readonly ILogger<AnalysisStatePusher> _logger;
    private readonly IServiceProvider _serviceProvider;

    public AnalysisStatePusher(EventNotificator notificator, AnalysisScheduler analysisScheduler, 
        ILogger<AnalysisStatePusher> logger, IServiceProvider serviceProvider)
    {
        _notificator = notificator;
        _analysisScheduler = analysisScheduler;
        _logger = logger;
        _serviceProvider = serviceProvider;

        // var x = Observable
        //     .Interval(TimeSpan.FromMilliseconds(500))
        //     .CombineLatest(_analysisScheduler.AnalysisStateStream)
        //     .Select((tuple => tuple.Second));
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
    }
}