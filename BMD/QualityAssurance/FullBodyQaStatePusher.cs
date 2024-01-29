using BMD.SignalRHub;

namespace BMD.QualityAssurance;

public class FullBodyQaStatePusher: IQaStatePusher
{
    private readonly ILogger<FullBodyQaStatePusher> _logger;
    private readonly EventNotificator _notificator;
    private readonly IQaService _qaService;

    public FullBodyQaStatePusher(EventNotificator notificator, IQaService qaService, ILogger<FullBodyQaStatePusher> logger)
    {
        _notificator = notificator;
        _qaService = qaService;
        _logger = logger;
        
        _qaService.QaStateStream().Subscribe(async state =>
        {
            try
            {
                // if (state.QaProgress is not null)
                // {
                //    Console.WriteLine(state.QaProgress.Total);
                // }
                await PushState(state);
            }
            catch (Exception e)
            {
                _logger.LogError("push qa state failed: {S}", e);
            }
        }, e =>
        {
            _logger.LogError("fullbody QA state push error: {E}", e);
        });
    }

    public async Task PushState(IQaState state)
    {
        await _notificator.Notify(state);
    }
}