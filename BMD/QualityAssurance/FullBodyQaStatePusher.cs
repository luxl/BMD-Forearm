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
        
        Console.WriteLine("sdfsdf");
        _qaService.QaStateStream().Subscribe(async state =>
        {
            try
            {
                await PushState(state);
            }
            catch (Exception e)
            {
                _logger.LogError("push qa state failed: {}", e);
            }
        }, e =>
        {
            _logger.LogError("fullbody QA state push error: {}", e);
        });
    }

    public async Task PushState(IQaState state)
    {
        await _notificator.Notify(state);
    }
}