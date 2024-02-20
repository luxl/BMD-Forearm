using BMD.Analysis.AnalysisType;
using System.Collections.Concurrent;
using System.Reactive.Linq;
using System.Reactive.Subjects;

namespace BMD.Analysis;

public class AnalysisScheduler
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ConcurrentDictionary<Guid, IAnalysisState?> _analysisStates = new();  // key is scanId, not analysisId
    private readonly ILogger<AnalysisScheduler> _logger;
    //private readonly Subject<AnalysisState> _stateSub = new();
    private readonly Subject<AnalysisRequest> _reqSub = new();
    public IObservable<IAnalysisState> AnalysisStateStream { get; }

    public AnalysisScheduler(ILogger<AnalysisScheduler> logger, IServiceProvider serviceProvider)
    {
        _logger = logger;
        _serviceProvider = serviceProvider;
        AnalysisStateStream = InitAnalysisStateStream();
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
            //OrthostaticSpineFullReq or OrthostaticSpineParamReq or OrthostaticSpineFullReq => new OrthostaticSpineAnalysis(_serviceProvider),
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
            WaterModelRoiReq or WaterModelParamReq or WaterModelFullReq => new WaterModelAnalysis(_serviceProvider),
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

    private IObservable<IAnalysisState> InitAnalysisStateStream()
    {
        var s = _reqSub.Select(r => Start(r).ToObservable())
            .Merge()
            .StartWith(new AnalysisState())
            .Publish()
            .RefCount();

        return s;
    }

    private async IAsyncEnumerable<IAnalysisState> Start<T>(T request) where T : AnalysisRequest
    {
        var states = request switch
        {
            MaskAndRoiAnalysisRequest r => StartRoiPartAnalysis(r),
            BmdParamsAnalysisRequest r => StartParamPartAnalysis(r),
            FullAnalysisRequest r => StartFullAnalysis(r, r.IgnoreMaskForRoi),
            // FullAnalysisButIgnoreMaskForRoiRequest r => _StartFullAnalysis(new FullAnalysisRequest
            // {
            //     PatientId = r.PatientId,
            //     StudyId = r.StudyId,
            //     AnalysisId = r.AnalysisId,
            //     ScanId = r.ScanId,
            //     Images = r.Images,
            //     ImageRoi = r.ImageRoi,
            //     ImageMask = r.ImageMask
            // }, true),
            _ => AsyncEnumerable.Empty<IAnalysisState>()
        };

        await foreach (var s in states)
        {
            yield return s;
        }
    }

    private static MaskAndRoiAnalysisRequest GetDetailRoiReq(FullAnalysisRequest request, bool ignoreMaskForRoi)
    {
        var simple = new MaskAndRoiAnalysisRequest
        {
            PatientId = request.PatientId,
            StudyId = request.StudyId,
            AnalysisId = request.AnalysisId,
            ScanId = request.ScanId,
            Images = request.Images,
            ImageRoi = request.ImageRoi,
            ImageMask = ignoreMaskForRoi ? null : request.ImageMask
        };

        return request switch
        {
            AtypicalFemurFractureFullReq => new AtypicalFemurFractureRoiReq(simple),
            BiFemurFullReq => new BiFemurRoiReq(simple),
            ForearmFullReq => new ForearmRoiReq(simple),
            FullBodyFullReq => new FullBodyRoiReq(simple),
            HandFullReq => new HandRoiReq(simple),
            KidFullReq => new KidRoiReq(simple),
            LateralSpineFullReq => new LateralSpineRoiReq(simple),
            LeftFemurFullReq => new LeftFemurRoiReq(simple),
            OrthopedicHipFullReq => new OrthopedicHipRoiReq(simple),
            OrthopedicKneeFullReq => new OrthopedicKneeRoiReq(simple),
            OrthostaticSpineFullReq => new OrthostaticSpineRoiReq(simple),
            RightFemurFullReq => new RightFemurRoiReq(simple),
            SmallAnimalFullReq => new SmallAnimalRoiReq(simple),
            WaterModelFullReq => new WaterModelRoiReq(simple),
            _ => throw new Exception("Unknown FullAnalysisRequest type")
        };
    }

    private static BmdParamsAnalysisRequest GetDetailParamReq<T>(T request, ImageMaskAndRoi roi) where T : FullAnalysisRequest
    {
        var simple = new BmdParamsAnalysisRequest
        {
            PatientId = request.PatientId,
            StudyId = request.StudyId,
            AnalysisId = request.AnalysisId,
            ScanId = request.ScanId,
            Images = request.Images,
            ImageMaskAndRoi = roi,
        };

        return
            request switch
            {
                OrthostaticSpineFullReq r => new OrthostaticSpineParamReq(simple)
                {
                    IgnoredSpines = r.IgnoredSpines
                },
                AtypicalFemurFractureFullReq => new AtypicalFemurFractureParamReq(simple),
                BiFemurFullReq => new BiFemurParamReq(simple),
                ForearmFullReq => new ForearmParamReq(simple),
                FullBodyFullReq => new FullBodyParamReq(simple),
                HandFullReq => new HandParamReq(simple),
                KidFullReq => new KidParamReq(simple),
                LateralSpineFullReq => new LateralSpineParamReq(simple),
                LeftFemurFullReq => new LeftFemurParamReq(simple),
                OrthopedicHipFullReq => new OrthopedicHipParamReq(simple),
                OrthopedicKneeFullReq => new OrthopedicKneeParamReq(simple),
                RightFemurFullReq => new RightFemurParamReq(simple),
                SmallAnimalFullReq => new SmallAnimalParamReq(simple),
                WaterModelFullReq => new WaterModelParamReq(simple),
                _ => throw new Exception("Unknown FullAnalysisRequest type")
            };
    }

    private async IAsyncEnumerable<IAnalysisState> StartFullAnalysis<T>(T request, bool ignoreMaskForRoi) where T : FullAnalysisRequest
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
        var roiSteam = StartRoiPartAnalysis(GetDetailRoiReq(request, ignoreMaskForRoi));

        await foreach (var s in roiSteam)
        {
            switch (s)
            {
                case RoiOnlyAysSuccessState x:
                    {
                        // ignore mask for roi means that do not recalculate mask
                        if (!ignoreMaskForRoi)
                        {
                            mask = x.ImageMask;
                        }
                        
                        roi = x.ImageRoi;
                        yield return new FullAysBusyState
                        {
                            ScanId = x.ScanId,
                            AnalysisId = x.AnalysisId,
                            AnalysisDate = DateTime.Now,
                            ImageMask = mask,
                            ImageRoi = x.ImageRoi,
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

        // water-model only calc roi
        if (request is WaterModelFullReq)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(50));
            var t = roi as WaterModelRoi;
            yield return new FullAysSuccessState
            {
                ScanId = request.ScanId,
                AnalysisId = request.AnalysisId,
                AnalysisDate = DateTime.Now,
                AnalysisResult = new WaterModelAysResult
                {
                    AnalysisId = request.AnalysisId,
                    SpineLines = t!.SpineLines,
                    SpineHeight = t.SpineHeight,
                    BoneDensity = t.BoneDensity
                },
                ImageRoi = roi,
                ImageMask = mask,
            };
            yield break;
        }
        
        var paramStream = StartParamPartAnalysis(GetDetailParamReq(request, maskAndRoi), true);

        await foreach (var s in paramStream)
        {
            yield return s;
        }

    }

    private async IAsyncEnumerable<IAnalysisState> StartRoiPartAnalysis(MaskAndRoiAnalysisRequest request)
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
            _logger.LogError("Analysis Failed for scan {S}, exception: {E}", request.ScanId, e);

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

    private async IAsyncEnumerable<IAnalysisState> StartParamPartAnalysis<T>(T request, bool isPartOfFull = false) where T : BmdParamsAnalysisRequest
    {
        if (isPartOfFull)
        {
            yield return new FullAysBusyState
            {
                ScanId = request.ScanId,
                AnalysisId = request.AnalysisId,
                AnalysisDate = DateTime.Now,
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
                },
                false => new BmdParamsOnlyAysSucceedState
                {
                    ScanId = request.ScanId,
                    AnalysisId = request.AnalysisId,
                    AnalysisDate = DateTime.Now,
                    ImageRoi = request.ImageMaskAndRoi?.ImageRoi,
                    ImageMask = request.ImageMaskAndRoi?.ImageMask,
                    AnalysisResult = result,
                }
            };
            // _analysisStates.AddOrUpdate(request.ScanId, _ => newAnalyzingState, (k, v) => newAnalyzingState);
        }
        catch (Exception e)
        {
            var ee = new Exception($"Analysis Failed for scan {request.ScanId}", e);
            _logger.LogError("Analysis Failed for scan {S}, exception: {E}", request.ScanId.ToString(), e);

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

    private static async Task<ImageMaskAndRoi> GetAnalysisMaskAndRoi(IAnalysis analyzer, MaskAndRoiAnalysisRequest request)
    {
        //todo: update db
        return await analyzer.GetImageMaskAndRoi(request);
    }

    private static async Task<IAnalysisResult> GetAnalysisResult(IAnalysis analyzer, BmdParamsAnalysisRequest request)
    {
        return await analyzer.GetAnalysisResult(request);
    }
}