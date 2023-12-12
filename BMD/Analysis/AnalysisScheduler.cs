using System.Collections.Concurrent;
using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using BMD.Analysis.AnalysisType;
using BMD.Recon;
using DataModel;
using static LinqToDB.Reflection.Methods.LinqToDB.Insert;

namespace BMD.Analysis;

public class AnalysisScheduler
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ConcurrentDictionary<Guid, IAnalysisState?> _analysisStates = new();  // key is scanId, not analysisId
    private readonly ILogger<AnalysisScheduler> _logger;
    private readonly Subject<AnalysisState> _stateSub = new();
    private readonly Subject<AnalysisRequest> _reqSub = new();
    public IObservable<IAnalysisState> AnalysisStateStream { get; }

    public AnalysisScheduler(ILogger<AnalysisScheduler> logger, IServiceProvider serviceProvider)
    {
        _logger = logger;
        _serviceProvider = serviceProvider;
        AnalysisStateStream = _AnalysisStateStream();
        AnalysisStateStream.Subscribe(s =>
        {
            _analysisStates.AddOrUpdate(s.ScanId, _ => s, (k, v) => s);
        });
    }

    public IAnalysis GetAnalyzerByRequest(AnalysisRequest request)
    {
        return request switch
        {
            LeftFemurRoiReq or LeftFemurParamReq or LeftFemurFullReq => new LeftFemurAnalysis(_serviceProvider),
            FullBodyRoiReq or FullBodyParamReq or FullBodyFullReq => new FullBodyAnalysis(_serviceProvider),
            OrthostaticSpineFullReq or OrthostaticSpineParamReq or OrthostaticSpineFullReq => new OrthostaticSpineAnalysis(_serviceProvider),
            AtypicalFemurFractureRoiReq or AtypicalFemurFractureParamReq or AtypicalFemurFractureFullReq => new AtypicalFemurFractureAnalysis(_serviceProvider),
            BiFemurRoiReq or BiFemurParamReq or BiFemurFullReq => new BiFemurAnalysis(_serviceProvider),
            ForearmRoiReq or ForearmParamReq or ForearmFullReq => new ForearmAnalysis(_serviceProvider),
            HandRoiReq or HandParamReq or HandFullReq => new HandAnalysis(_serviceProvider),
            KidRoiReq or KidParamReq or KidFullReq => new KidAnalysis(_serviceProvider),
            LateralSpineRoiReq or LateralSpineParamReq or LateralSpineFullReq => new LateralSpineAnalysis(_serviceProvider),
            OrthopedicHipRoiReq or OrthopedicHipParamReq or OrthopedicHipFullReq => new OrthopedicHipAnalysis(_serviceProvider),
            OrthopedicKneeRoiReq or OrthopedicKneeParamReq or OrthopedicKneeFullReq => new OrthopedicKneeAnalysis(_serviceProvider),
            OrthostaticSpineRoiReq or OrthostaticSpineParamReq or OrthostaticSpineFullReq => new OrthostaticSpineAnalysis(_serviceProvider),
            RightFemurRoiReq or RightFemurParamReq or RightFemurFullReq => new RightFemurAnalysis(_serviceProvider),
            SmallAnimalRoiReq or SmallAnimalParamReq or SmallAnimalFullReq => new SmallAnimalAnalysis(_serviceProvider),
            _ => throw new Exception($"Unknown analysis request")
        };
    }

    public IAnalysisState? GetAnalysisStateByScanId(Guid scanId)
    {
        _analysisStates.TryGetValue(scanId, out var state);
        return state;
    }

    public void UpdateAnalysisStateByScanId(Guid scanId, IAnalysisState state)
    {
        _analysisStates.AddOrUpdate(scanId, k => state, (k, v) => state);
    }

    public void DeleteAnalysisStateByScanId(Guid scanId)
    {
        _analysisStates.TryRemove(scanId, out _);
    }
    
    // todo: need a stop running analysis method
    public void RemoveCachedStateByScanId(Guid scanId)
    {
        _analysisStates.TryRemove(scanId, out _);
    }

    public async Task<bool> StartAnalysis(AnalysisRequest request)
    {
        //todo: check if we can start
        _reqSub.OnNext(request);
        return true;
    }

    private IObservable<IAnalysisState> _AnalysisStateStream()
    {
        var s = _reqSub.Select(r => _Start(r).ToObservable())
            .Merge()
            .StartWith(new AnalysisState())
            .Publish().RefCount();

        return s;
    }

    private async IAsyncEnumerable<IAnalysisState> _Start<T>(T request) where T : AnalysisRequest
    {
        var states = request switch
        {
            MaskAndRoiAnalysisRequest r => _StartRoiPartAnalysis(r),
            BmdParamsAnalysisRequest r => _StartParamPartAnalysis(r),
            FullAnalysisRequest r => _StartFullAnalysis(r),
            _ => AsyncEnumerable.Empty<IAnalysisState>()
        };

        await foreach (var s in states)
        {
            yield return s;
        }
    }
    
    private T _InnerGetDetailRoi<T>(FullAnalysisRequest request) where T: MaskAndRoiAnalysisRequest, new()
    {
        return new T
        {
            PatientId = request.PatientId,
            StudyId = request.StudyId,
            AnalysisId = request.AnalysisId,
            ScanId = request.ScanId,
            Images = request.Images,
            ImageRoi = request.ImageRoi,
            ImageMask = request.ImageMask
        };
    }

    private MaskAndRoiAnalysisRequest GetDetailRoiReq(FullAnalysisRequest request)
    {
        return request switch
        {
            AtypicalFemurFractureFullReq  => _InnerGetDetailRoi<AtypicalFemurFractureRoiReq>(request),
            BiFemurFullReq  => _InnerGetDetailRoi<BiFemurRoiReq>(request),
            ForearmFullReq  => _InnerGetDetailRoi<ForearmRoiReq>(request),
            FullBodyFullReq  => _InnerGetDetailRoi<FullBodyRoiReq>(request),
            HandFullReq  => _InnerGetDetailRoi<HandRoiReq>(request),          
            KidFullReq  => _InnerGetDetailRoi<KidRoiReq>(request),
            LateralSpineFullReq  => _InnerGetDetailRoi<LateralSpineRoiReq>(request),
            LeftFemurFullReq  => _InnerGetDetailRoi<LeftFemurRoiReq>(request),
            OrthopedicHipFullReq  => _InnerGetDetailRoi<OrthopedicHipRoiReq>(request),
            OrthopedicKneeFullReq  => _InnerGetDetailRoi<OrthopedicKneeRoiReq>(request),    
            OrthostaticSpineFullReq  => _InnerGetDetailRoi<OrthostaticSpineRoiReq>(request),
            RightFemurFullReq  => _InnerGetDetailRoi<RightFemurRoiReq>(request),
            SmallAnimalFullReq  => _InnerGetDetailRoi<SmallAnimalRoiReq>(request),
            _ => throw new Exception("Unknown FullAnalysisRequest type")
        };
    }

    private T _InnerGetDetailParamReq<T>(FullAnalysisRequest request, ImageMaskAndRoi roi) where T : BmdParamsAnalysisRequest, new()
    {
        return new T
        {
            PatientId = request.PatientId,
            StudyId = request.StudyId,
            AnalysisId = request.AnalysisId,
            ScanId = request.ScanId,
            Images = request.Images,
            ImageMaskAndRoi = roi
        };
    }
    private BmdParamsAnalysisRequest GetDetailParamReq(FullAnalysisRequest request, ImageMaskAndRoi roi) 
    {
        return request switch
        {
            AtypicalFemurFractureFullReq  => _InnerGetDetailParamReq<AtypicalFemurFractureParamReq>(request, roi),
            BiFemurFullReq  => _InnerGetDetailParamReq<BiFemurParamReq>(request, roi),
            ForearmFullReq  => _InnerGetDetailParamReq<ForearmParamReq>(request, roi),
            FullBodyFullReq  => _InnerGetDetailParamReq<FullBodyParamReq>(request, roi),
            HandFullReq  => _InnerGetDetailParamReq<HandParamReq>(request, roi),            
            KidFullReq  => _InnerGetDetailParamReq<KidParamReq>(request, roi),
            LateralSpineFullReq  => _InnerGetDetailParamReq<LateralSpineParamReq>(request, roi),
            LeftFemurFullReq  => _InnerGetDetailParamReq<LeftFemurParamReq>(request, roi),
            OrthopedicHipFullReq  => _InnerGetDetailParamReq<OrthopedicHipParamReq>(request, roi),
            OrthopedicKneeFullReq  => _InnerGetDetailParamReq<OrthopedicKneeParamReq>(request, roi),            
            OrthostaticSpineFullReq  => _InnerGetDetailParamReq<OrthostaticSpineParamReq>(request, roi),
            RightFemurFullReq  => _InnerGetDetailParamReq<RightFemurParamReq>(request, roi),
            SmallAnimalFullReq  => _InnerGetDetailParamReq<SmallAnimalParamReq>(request, roi),
            _ => throw new Exception("Unknown FullAnalysisRequest type")
        };
    }
    
    private async IAsyncEnumerable<IAnalysisState> _StartFullAnalysis<T>(T request) where T : FullAnalysisRequest
    {
        //todo check if is analyzing
        var state = GetAnalysisStateByScanId(request.ScanId);
        if (state is not null && state.IsBusy())
        {
            _logger.LogWarning("Scan {S} is already analyzing, ignore new request", request.ScanId.ToString());
            yield break;
        }

        // ImageMaskAndRoi? maskAndRoi = null;
        ImageMask? mask = request.ImageMask;
        IImageRoi? roi = request.ImageRoi;
        var roiSteam = _StartRoiPartAnalysis(GetDetailRoiReq(request));

        string[]? ignoreSpines = request switch
        {
            OrthostaticSpineFullReq r => r.IgnoredSpines,
            _ => null
        };
        // var ignoreSpines = typeof(T).IsAssignableFrom(typeof(OrthostaticSpineFullReq)) ? (request as OrthostaticSpineFullReq).IgnoredSpines : null;

        await foreach (var s in roiSteam)
        {
            switch (s)
            {
                case RoiOnlyAysSuccessState x:
                {
                    mask = x.ImageMask;
                    roi = x.ImageRoi;
                    yield return new FullAysBusyState
                    {
                        ScanId = x.ScanId,
                        AnalysisId = x.AnalysisId,
                        AnalysisDate = DateTime.Now,
                        ImageMask = x.ImageMask,
                        ImageRoi = x.ImageRoi,
                        IgnoredSpines = ignoreSpines
                    };
                    break;
                }
                case RoiOnlyAysBusyState x:
                    yield return new FullAysBusyState
                    {
                        ScanId = x.ScanId,
                        AnalysisId = x.AnalysisId,
                        AnalysisDate = DateTime.Now,
                        ImageMask = null,
                        ImageRoi = null,
                        IgnoredSpines = ignoreSpines
                    };
                    break;
                case RoiOnlyAysFailState x:
                    yield return new FullAysFailState
                    {
                        ScanId = x.ScanId,
                        AnalysisId = x.AnalysisId,
                        AnalysisDate = DateTime.Now,
                        ErrMsg = x.ErrMsg
                    };
                    yield break;
                default:
                    _logger.LogError("unknown roi analysis state");
                    yield break;
            }
        }

        if (roi is null)
        {
            _logger.LogError("roi, unable to calc params");
            yield return new FullAysFailState
            {
                ScanId = request.ScanId,
                AnalysisId = request.AnalysisId,
                AnalysisDate = DateTime.Now,
                ErrMsg = "roi is null, unable to calc params"
            };
            yield break;
        }
        var maskAndRoi = new ImageMaskAndRoi
        {
            ImageMask = mask,
            ImageRoi = roi
        };
        var paramStream = _StartParamPartAnalysis(GetDetailParamReq(request, maskAndRoi), true);

        await foreach (var s in paramStream)
        {
            yield return s;
        }
        
    }

    private async IAsyncEnumerable<IAnalysisState> _StartRoiPartAnalysis(MaskAndRoiAnalysisRequest request)
    {

        yield return new RoiOnlyAysBusyState
        {
            ScanId = request.ScanId,
            AnalysisId = request.AnalysisId,
            AnalysisDate = DateTime.Now
        };

        IAnalysisState state;
        try
        {
            var analyzer = GetAnalyzerByRequest(request);
            var maskAndRoi = await GetAnalysisMaskAndRoi(analyzer, request);
            state = new RoiOnlyAysSuccessState
            {
                ScanId = request.ScanId,
                AnalysisId = request.AnalysisId,
                AnalysisDate = DateTime.Now,
                ImageMask = maskAndRoi.ImageMask,
                ImageRoi = maskAndRoi.ImageRoi
            };
            // _analysisStates.AddOrUpdate(request.ScanId, _ => newAnalyzingState, (k, v) => newAnalyzingState);
        }
        catch (Exception e)
        {
            var ee = new Exception($"Analysis Failed for scan {request.ScanId}", e);
            _logger.LogError("Analysis Failed for scan {S}, exception: {E}",request.ScanId, e);

            state = new RoiOnlyAysFailState
            {
                ScanId = request.ScanId,
                AnalysisId = request.AnalysisId,
                AnalysisDate = DateTime.Now,
                ErrMsg = ee.ToString()
            };

            // _analysisStates.TryAdd(request.ScanId, s);
        }

        yield return state;
    }

    private async IAsyncEnumerable<IAnalysisState> _StartParamPartAnalysis<T>(T request, bool isPartOfFull = false) where T : BmdParamsAnalysisRequest
    {
        var ignoreSpines = typeof(T).Equals(typeof(OrthostaticSpineParamReq)) ? (request as OrthostaticSpineParamReq).IgnoredSpines : null;

        if (isPartOfFull)
        {
            yield return new FullAysBusyState
            {
                ScanId = request.ScanId,
                AnalysisId = request.AnalysisId,
                AnalysisDate = DateTime.Now,
                IgnoredSpines = ignoreSpines
            };
        }
        else
        {
            yield return new BmdParamsOnlyAysBusyState
            {
                ScanId = request.ScanId,
                AnalysisId = request.AnalysisId,
                AnalysisDate = DateTime.Now,
                ImageRoi = request.ImageMaskAndRoi?.ImageRoi,
                ImageMask = request.ImageMaskAndRoi?.ImageMask,
                IgnoredSpines = ignoreSpines
            };
        }

        IAnalysisState state;
        try
        {
            var analyzer = GetAnalyzerByRequest(request);
            var result = await GetAnalysisResult(analyzer, request);
            state = isPartOfFull switch
            {
                true => new FullAysSuccessState
                {
                    ScanId = request.ScanId,
                    AnalysisId = request.AnalysisId,
                    AnalysisDate = DateTime.Now,
                    AnalysisResult = result,
                    ImageRoi = request.ImageMaskAndRoi?.ImageRoi,
                    ImageMask = request.ImageMaskAndRoi?.ImageMask,
                    IgnoredSpines = ignoreSpines
                },
                false => new BmdParamsOnlyAysSucceedState
                {
                    ScanId = request.ScanId,
                    AnalysisId = request.AnalysisId,
                    AnalysisDate = DateTime.Now,
                    ImageRoi = request.ImageMaskAndRoi?.ImageRoi,
                    ImageMask = request.ImageMaskAndRoi?.ImageMask,
                    AnalysisResult = result,
                    IgnoredSpines = ignoreSpines
                }
            };
            // _analysisStates.AddOrUpdate(request.ScanId, _ => newAnalyzingState, (k, v) => newAnalyzingState);
        }
        catch (Exception e)
        {
            var ee = new Exception($"Analysis Failed for scan {request.ScanId}", e);
            _logger.LogError("Analysis Failed for scan {S}, exception: {E}",request.ScanId.ToString(), e);

            state = isPartOfFull switch
            {
                true => new FullAysFailState
                {
                    ScanId = request.ScanId,
                    AnalysisId = request.AnalysisId,
                    AnalysisDate = DateTime.Now,
                    ErrMsg = ee.ToString()
                },
                false => new BmdParamsOnlyAysFailState
                {
                    ScanId = request.ScanId,
                    AnalysisId = request.AnalysisId,
                    AnalysisDate = DateTime.Now,
                    ErrMsg = ee.ToString()
                }
            };
            // _analysisStates.TryAdd(request.ScanId, s);
        }

        yield return state;
    }

    private async Task<ImageMaskAndRoi> GetAnalysisMaskAndRoi(IAnalysis analyzer, MaskAndRoiAnalysisRequest request)
    {
        //todo: update db
        return await analyzer.GetImageMaskAndRoi(request);
    }

    private async Task<IAnalysisResult> GetAnalysisResult(IAnalysis analyzer, BmdParamsAnalysisRequest request)
    {
        return await analyzer.GetAnalysisResult(request);
    }
}