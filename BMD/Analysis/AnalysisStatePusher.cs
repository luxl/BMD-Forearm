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
        x.Subscribe(async state =>
        {
            try
            {
                await _notificator.Notify(state);
            }
            catch (Exception e)
            {
                _logger.LogError("send server analysis state error: {E}", e.Message);
            }
        });
    }
}