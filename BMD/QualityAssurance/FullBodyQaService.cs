using System.Reactive.Linq;
using System.Reactive.Subjects;
using BMD.Analysis;
using BMD.DeviceControl;
using BMD.QualityAssurance.QaType;
using BMD.Recon;
using BMD.Scan;
using DataModel;
using HQLCache;

namespace BMD.QualityAssurance;

public class FullBodyQaService: IQaService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<FullBodyQaService> _logger;
    private readonly FullBodyDeviceControl _deviceControl;
    private readonly IScanFlow _scanControlService;
    private readonly ScanReqCreator _scanReqCreator;
    private readonly IReconFlow _reconService;
    private readonly IServiceScopeFactory _serviceScope;
    private readonly Subject<Guid> _startQaEvents = new ();
    private readonly Subject<Guid> _stopQaEvents = new();
    private readonly BehaviorSubject<IQaState> _qaState = new(new WaitingStartState());
    private readonly LRUCache<Guid, BmdAndCompositionImage> _imageCache = new(2);
    private readonly LRUCache<Guid, ImageMask> _maskCache = new(2);

    public FullBodyQaService(FullBodyDeviceControl deviceControl, ILogger<FullBodyQaService> logger, IScanFlow scanControlService, 
        IServiceScopeFactory serviceScopeFactory, IReconFlow reconService, ScanReqCreator scanReqCreator, IConfiguration configuration)
    {
        _deviceControl = deviceControl;
        _scanControlService = scanControlService;
        _scanReqCreator = scanReqCreator;
        _configuration = configuration;
        _reconService = reconService;
        _serviceScope = serviceScopeFactory;
        _logger = logger;
        InitQaStateStream().Subscribe(v =>
        {
            // Console.WriteLine($"{v.QaProgress.Kind}");
            _qaState.OnNext(v);
        }, e =>
        {
            _logger.LogError("Qa service exception: {E}", e);
        });
    }

    public async Task StartQa(Guid qaId)
    {
        await _deviceControl.SetLaserPower(true);
        _startQaEvents.OnNext(qaId);
    }

    public Task StopQa(Guid qaId)
    {
        _stopQaEvents.OnNext(qaId);
        return Task.CompletedTask;
    }

    private IObservable<IQaState> QaProgress(IQaOperation qa, Guid qaId)
    {
        var x = qa.DoQa(qaId);
        return x.Select(v => new DoingQaState
            {
                QaId = qaId,
                QaProgress = v
            } as IQaState)
            .Merge(_stopQaEvents.Select<Guid, IQaState>(_ => throw new Exception("user cancel QA"))
                .TakeUntil(x.TakeLast(1)))
            .Catch((Exception e) =>
            {
                _logger.LogError("Error in QA: {E}", e);
                // todo: enable keypad
                

                return Observable.FromAsync(async () =>
                {
                    Console.WriteLine($"qa type: {qa.GetType()}");
                    await qa.StopQa(qaId);
                    return new QaFailedState
                    {
                        QaId = qaId,
                        QaProgress = null,
                        ErrMsg = e.Message
                    };
                });
            }).Publish().RefCount();
    }

    private static IObservable<IQaState> GoToNextIfDone(IObservable<IQaState> curr, IObservable<IQaState> next)
    {
        return curr.Select(v => v switch
            {
                QaFailedState vv => Observable.Return(vv),
                _ => (v.QaProgress.Total == 100) switch
                {
                    true =>  next.Prepend(v),
                    false => Observable.Return(v)
                }
            })
            .Switch();
    }

    private static IObservable<IQaState> MergeSteps(IEnumerable<IObservable<IQaState>> steps)
    {
        var observables = steps as IObservable<IQaState>[] ?? steps.ToArray();
        return GoToNextIfDone(observables.First(), 
            observables.Length == 2 ? observables.Last() : MergeSteps(observables.Skip(1)));
    }

    private IObservable<IQaState> InitQaStateStream()
    {
        return _startQaEvents.Select(qaId =>
        {
            var baseQa = QaProgress(new BaseQualityAssurance(_deviceControl, _serviceScope), qaId);
            var machineryQa = QaProgress(new MachineryQualityAssurance(_deviceControl, _serviceScope), qaId);
            var xRayQa = QaProgress(new XRayQualityAssurance(_deviceControl, _serviceScope), qaId);
            var caliQa =
                QaProgress(
                    new CalibrationQualityAssurance(_scanControlService, _scanReqCreator, _deviceControl, _serviceScope,
                        _reconService, _configuration, _imageCache, _maskCache), qaId);
            var modelQa = QaProgress(new ModelQualityAssurance(_deviceControl, _serviceScope, _imageCache, _maskCache), qaId);
            var succeed = Observable.Return(new QaSucceedState
            {
                QaId = qaId,
                QaProgress = new ModelQaProgress
                {
                    QaId = qaId,
                    Total = 100,
                    BmdProgress = 100,
                    BmcProgress = 100,
                    AreaProgress = 100,
                    EdgeProgress = 100
                }
            });
            var queue = new[] { baseQa, machineryQa, xRayQa, caliQa, modelQa, succeed };
            var x = MergeSteps(queue);
            return x;
        }).Switch();
    }

    public IObservable<IQaState> QaStateStream()
    {
        return _qaState.AsObservable().Publish().RefCount();
    }
}