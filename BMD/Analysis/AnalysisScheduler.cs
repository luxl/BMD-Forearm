using System.Collections.Concurrent;
using System.Reactive;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using BMD.Analysis.AnalysisType;
using BMD.Recon;
using DataModel;

namespace BMD.Analysis;

public class AnalysisScheduler
{
    private readonly ConcurrentDictionary<Guid, AnalysisState?> _analysisStates = new();  // key is scanId, not analysisId
    private readonly BmdDb _db;
    private readonly ILogger<AnalysisScheduler> _logger;
    private readonly Subject<AnalysisState> _stateSub = new();
    private readonly Subject<AnalysisRequest> _reqSub = new();

    public AnalysisScheduler(BmdDb db, ILogger<AnalysisScheduler> logger)
    {
        _db = db;
        _logger = logger;
    }

    public IAnalysis GetAnalyzerByRequest(AnalysisRequest request)
    {
        return request switch
        {
            LeftFemurRoiReq or LeftFemurParamReq or LeftFemurFullReq => new LeftFemurAnalysis(),
            FullBodyRoiReq or FullBodyParamReq or FullBodyFullReq => new FullBodyAnalysis(),
            OrthostaticSpineFullReq or OrthostaticSpineParamReq or OrthostaticSpineFullReq => new OrthostaticSpineAnalysis(),
            AtypicalFemurFractureRoiReq or AtypicalFemurFractureParamReq or AtypicalFemurFractureFullReq => new AtypicalFemurFractureAnalysis(),
            BiFemurRoiReq or BiFemurParamReq or BiFemurFullReq => new BiFemurAnalysis(),
            ForearmRoiReq or ForearmParamReq or ForearmFullReq => new ForearmAnalysis(),
            HandRoiReq or HandParamReq or HandFullReq => new HandAnalysis(),
            KidRoiReq or KidParamReq or KidFullReq => new KidAnalysis(),
            LateralSpineRoiReq or LateralSpineParamReq or LateralSpineKneeFullReq => new LateralSpineAnalysis(),
            OrthopedicHipRoiReq or OrthopedicHipParamReq or OrthopedicHipFullReq => new OrthopedicHipAnalysis(),
            OrthopedicKneeRoiReq or OrthopedicKneeParamReq or OrthopedicKneeFullReq => new OrthopedicKneeAnalysis(),
            OrthostaticSpineRoiReq or OrthostaticSpineParamReq or OrthostaticSpineFullReq => new OrthostaticSpineAnalysis(),
            RightFemurRoiReq or RightFemurParamReq or RightFemurFullReq => new RightFemurAnalysis(),
            SmallAnimalRoiReq or SmallAnimalParamReq or SmallAnimalFullReq => new SmallAnimalAnalysis(),
            _ => throw new Exception($"Unknown analysis request")
        };
    }

    public AnalysisState? GetAnalysisStateByScanId(Guid scanId)
    {
        _analysisStates.TryGetValue(scanId, out var state);
        return state;
    }

    public async Task<bool> StartAnalysis(AnalysisRequest request)
    {
        //todo: check if we can start
        _reqSub.OnNext(request);
        return true;
    }

    private IObservable<AnalysisState> _AnalysisStateStream()
    {
        var s = _reqSub.Select(r => _Start(r).ToObservable()).Switch();

        return s;
    }

    private async IAsyncEnumerable<AnalysisState> _Start(AnalysisRequest request)
    {
        var states = request switch
        {
            MaskAndRoiAnalysisRequest r => _StartRoiPartAnalysis(r),
            BmdParamsAnalysisRequest r => _StartParamPartAnalysis(r),
            FullAnalysisRequest r => _StartFullAnalysis(r),
            _ => throw new Exception("unknown request")
        };

        await foreach (var s in states)
        {
            yield return s;
        }
    }

    private MaskAndRoiAnalysisRequest GetDetailRoiReq(FullAnalysisRequest request)
    {
        return request switch
        {
            AtypicalFemurFractureFullReq  => new AtypicalFemurFractureRoiReq
            {
                AnalysisId = request.AnalysisId,
                ScanId = request.ScanId,
                Images = request.Images
            },
            
            _ => throw new Exception("Unknown FullAnalysisRequest type")
        };
    }
    
    private async IAsyncEnumerable<AnalysisState> _StartFullAnalysis(FullAnalysisRequest request)
    {
        // check if is analyzing
        var state = GetAnalysisStateByScanId(request.ScanId);
        if (state is not null && state.IsBusy())
        {
            _logger.LogWarning("Scan {S} is already analyzing, ignore new request", request.ScanId);
            yield break;
        }

        ImageMaskAndRoi? maskAndRoi = null;
        MaskAndRoiAnalysisRequest? roiReq = request switch
        {
            
            _ => null
        };
        if (roiReq is null)
        {
            _logger.LogError("Full analysis request is not one of the body part");
            yield break;
        }
        var roiSteam = _StartRoiPartAnalysis(new MaskAndRoiAnalysisRequest
        {
            AnalysisId = request.AnalysisId,
            ScanId = request.ScanId,
            Images = request.Images
        });
        await foreach (var s in roiSteam)
        {
            switch (s)
            {
                case RoiOnlyAysSuccessState x:
                {
                    maskAndRoi = x.ImageMaskAndRoi;
                    yield return new FullAysBusyState
                    {
                        ScanId = x.ScanId,
                        AnalysisId = x.AnalysisId,
                        AnalysisDate = DateTime.Now,
                        ImageMaskAndRoi = x.ImageMaskAndRoi
                    };
                    break;
                }
                case RoiOnlyAysBusyState x:
                    yield return new FullAysBusyState
                    {
                        ScanId = x.ScanId,
                        AnalysisId = x.AnalysisId,
                        AnalysisDate = DateTime.Now,
                        ImageMaskAndRoi = null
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

        if (maskAndRoi is null) yield break;
        
        var paramStream = _StartParamPartAnalysis(new BmdParamsAnalysisRequest
        {
            AnalysisId = request.AnalysisId,
            ScanId = request.ScanId,
            Images = request.Images,
            ImageMaskAndRoi = maskAndRoi
        }, true);

        await foreach (var s in paramStream)
        {
            yield return s;
        }
        
    }

    private async IAsyncEnumerable<AnalysisState> _StartRoiPartAnalysis(MaskAndRoiAnalysisRequest request)
    {

        yield return new RoiOnlyAysBusyState
        {
            ScanId = request.ScanId,
            AnalysisId = request.AnalysisId,
            AnalysisDate = DateTime.Now
        };

        AnalysisState state;
        try
        {
            var analyzer = GetAnalyzerByRequest(request);
            var maskAndRoi = await GetAnalysisMaskAndRoi(analyzer, request);
            state = new RoiOnlyAysSuccessState
            {
                ScanId = request.ScanId,
                AnalysisId = request.AnalysisId,
                AnalysisDate = DateTime.Now,
                ImageMaskAndRoi = maskAndRoi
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

    private async IAsyncEnumerable<AnalysisState> _StartParamPartAnalysis(BmdParamsAnalysisRequest request, bool isPartOfFull = false)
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
                AnalysisDate = DateTime.Now
            };
        }

        AnalysisState state;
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
                    ImageMaskAndRoi = null,
                    AnalysisResult = result,
                },
                false => new BmdParamsOnlyAysSucceedState
                {
                    ScanId = request.ScanId,
                    AnalysisId = request.AnalysisId,
                    AnalysisDate = DateTime.Now,
                    AnalysisResult = result
                }
            };
            // _analysisStates.AddOrUpdate(request.ScanId, _ => newAnalyzingState, (k, v) => newAnalyzingState);
        }
        catch (Exception e)
        {
            var ee = new Exception($"Analysis Failed for scan {request.ScanId}", e);
            _logger.LogError("Analysis Failed for scan {S}, exception: {E}",request.ScanId, e);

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

    private async Task<AnalysisResult> GetAnalysisResult(IAnalysis analyzer, BmdParamsAnalysisRequest request)
    {
        return await analyzer.GetAnalysisResult(request);
    }
}