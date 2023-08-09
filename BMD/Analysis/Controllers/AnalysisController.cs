using BMD.Analysis.AnalysisType;
using BMD.Image;
using BMD.Recon;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Analysis.Controllers;

[ApiController]
[Route("/api/analysis")]
public class AnalysisController: ControllerBase
{
    private readonly ILogger<AnalysisController> _logger;
    private readonly BmdDb _db;
    private readonly ImageQueryService _imageQueryService;
    private readonly AnalysisScheduler _analysisScheduler;

    public AnalysisController(BmdDb db, ImageQueryService imageQueryService, AnalysisScheduler analysisScheduler, ILogger<AnalysisController> logger)
    {
        _db = db;
        _imageQueryService = imageQueryService;
        _analysisScheduler = analysisScheduler;
        _logger = logger;
    }

    // 获取scan的分析状态
    [HttpGet("state/scan-id/{scanId:guid}")]
    public async Task<IAnalysisState?> GetAnalysisState(Guid scanId)
    {
        // get from memory first
        var s = _analysisScheduler.GetAnalysisStateByScanId(scanId);
        if (s is not null)
        {
            return s;
        }
        
        // get from db from not found
        try
        {
            var sdb = await _db.Analysis.ScanAnalyses.Where(sa => sa.ScanId == scanId).SingleAsync();
            return new FullAysSuccessState
            {
                ScanId = sdb.ScanId,
                AnalysisId = sdb.AnalysisId,
                AnalysisDate = default,
                AnalysisResult = null
            };
        }
        catch (Exception e)
        {
            _logger.LogWarning("no analysis fount for scan{ScanId}", scanId);
        }
        
        // return null if both not found
        return null;
    }
    
    // 开始全部分析
    [HttpPost("{analysisId:guid}/scan/{scanId:guid}/{scanType}/full")]
    public async Task<bool> StartFullAnalysis(Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        var req = await GetFullAysByScan(scanId, analysisId, scanType, token);
        return await _analysisScheduler.StartAnalysis(req);
    }
    
    // 开始roi分析
    [HttpPost("{analysisId:guid}/scan/{scanId:guid}/{scanType}/roi")]
    public async Task<bool> StartRoiAnalysis(Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        var req = await GetRoiReqByScan(scanId, analysisId, scanType, token);
        return await _analysisScheduler.StartAnalysis(req);
    }
    
    // 开始bmd参数分析, using signalR may be a better choice
    [HttpPost("{analysisId:guid}/scan/{scanType}/{scanId:guid}/param")]
    public async Task<bool> StartParamAnalysis(Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        //todo: roi is from http request body, get it using scanType
        
        var maskAndRoi = new ImageMaskAndRoi();
        var req = await GetParamReqByScan(scanId, analysisId, maskAndRoi, scanType, token);
        return await _analysisScheduler.StartAnalysis(req);
    }
    
    // 结束分析
    [HttpPost("{analysisId:guid}/scan/{scanId:guid}/finish")]
    public async Task EndAnalysis(Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        //todo: end analysis process
    }

    private T _InnerGetDetailRoi<T>(Guid scanId, Guid aysId, DoubleEnergyImage image) where T: AnalysisRequest, new()
    {
        return new T
        {
            AnalysisId = aysId,
            ScanId = scanId,
            Images = image
        };
    }
    
    private T _InnerGetDetailParamReq<T>(Guid scanId, Guid aysId, DoubleEnergyImage image, ImageMaskAndRoi roi) where T: BmdParamsAnalysisRequest, new()
    {
        return new T
        {
            AnalysisId = aysId,
            ScanId = scanId,
            Images = image,
            ImageMaskAndRoi = roi
        };
    }
    
    private async Task<AnalysisRequest> GetFullAysByScan(Guid scanId, Guid aysId, string scanType, CancellationToken token)
    {
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        // var img = new DoubleEnergyImage
        // {
        //     ScanId = default,
        //     HighEnergyImage = null,
        //     LowEnergyImage = null
        // };
        
        // var s = await _db.Scan.Scans.Where(ss => ss.Id == scanId).Select(ss => ss.ScanType).SingleAsync();
        return scanType switch
        {
            "AtypicalFemurFracture" => _InnerGetDetailRoi<AtypicalFemurFractureFullReq>(scanId, aysId, img),
            "BiFemur" => _InnerGetDetailRoi<BiFemurFullReq>(scanId, aysId, img),
            "Forearm" => _InnerGetDetailRoi<ForearmFullReq>(scanId, aysId, img),
            "FullBody" => _InnerGetDetailRoi<FullBodyFullReq>(scanId, aysId, img),
            "Hand" => _InnerGetDetailRoi<HandFullReq>(scanId, aysId, img),
            "Kid" => _InnerGetDetailRoi<KidFullReq>(scanId, aysId, img),
            "LateralSpine" => _InnerGetDetailRoi<LateralSpineFullReq>(scanId, aysId, img),
            "LeftFemur" => _InnerGetDetailRoi<LeftFemurFullReq>(scanId, aysId, img),
            "OrthopedicHip" => _InnerGetDetailRoi<OrthopedicHipFullReq>(scanId, aysId, img),
            "OrthopedicKnee" => _InnerGetDetailRoi<OrthopedicKneeFullReq>(scanId, aysId, img),
            "OrthostaticSpine" => _InnerGetDetailRoi<OrthostaticSpineFullReq>(scanId, aysId, img),
            "RightFemur" => _InnerGetDetailRoi<RightFemurFullReq>(scanId, aysId, img),
            "SmallAnimal" => _InnerGetDetailRoi<SmallAnimalFullReq>(scanId, aysId, img),
            _ => throw new Exception($"unable to parse full-analysis-req, unknown scan type{scanType}")
        };
    }

    private async Task<AnalysisRequest> GetRoiReqByScan(Guid scanId, Guid aysId, string scanType, CancellationToken token)
    {
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        
        // var s = await _db.Scan.Scans.Where(ss => ss.Id == scanId).Select(ss => ss.ScanType).SingleAsync();
        return scanType switch
        {
            "AtypicalFemurFracture" => _InnerGetDetailRoi<AtypicalFemurFractureRoiReq>(scanId, aysId, img),
            "BiFemur" => _InnerGetDetailRoi<BiFemurRoiReq>(scanId, aysId, img),
            "Forearm" => _InnerGetDetailRoi<ForearmRoiReq>(scanId, aysId, img),
            "FullBody" => _InnerGetDetailRoi<FullBodyRoiReq>(scanId, aysId, img),
            "Hand" => _InnerGetDetailRoi<HandRoiReq>(scanId, aysId, img),
            "Kid" => _InnerGetDetailRoi<KidRoiReq>(scanId, aysId, img),
            "LateralSpine" => _InnerGetDetailRoi<LateralSpineRoiReq>(scanId, aysId, img),
            "LeftFemur" => _InnerGetDetailRoi<LeftFemurRoiReq>(scanId, aysId, img),
            "OrthopedicHip" => _InnerGetDetailRoi<OrthopedicHipRoiReq>(scanId, aysId, img),
            "OrthopedicKnee" => _InnerGetDetailRoi<OrthopedicKneeRoiReq>(scanId, aysId, img),
            "OrthostaticSpine" => _InnerGetDetailRoi<OrthostaticSpineRoiReq>(scanId, aysId, img),
            "RightFemur" => _InnerGetDetailRoi<RightFemurRoiReq>(scanId, aysId, img),
            "SmallAnimal" => _InnerGetDetailRoi<SmallAnimalRoiReq>(scanId, aysId, img),
            _ => throw new Exception($"unable to parse full-analysis-req, unknown scan type{scanType}")
        };
    }

    private async Task<AnalysisRequest> GetParamReqByScan(Guid scanId, Guid aysId, ImageMaskAndRoi roi, string scanType, CancellationToken token)
    {
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        
        // var s = await _db.Scan.Scans.Where(ss => ss.Id == scanId).Select(ss => ss.ScanType).SingleAsync();
        return scanType switch
        {
            "AtypicalFemurFracture" => _InnerGetDetailParamReq<AtypicalFemurFractureParamReq>(scanId, aysId, img, roi),
            "BiFemur" => _InnerGetDetailParamReq<BiFemurParamReq>(scanId, aysId, img, roi),
            "Forearm" => _InnerGetDetailParamReq<ForearmParamReq>(scanId, aysId, img, roi),
            "FullBody" => _InnerGetDetailParamReq<FullBodyParamReq>(scanId, aysId, img, roi),
            "Hand" => _InnerGetDetailParamReq<HandParamReq>(scanId, aysId, img, roi),
            "Kid" => _InnerGetDetailParamReq<KidParamReq>(scanId, aysId, img, roi),
            "LateralSpine" => _InnerGetDetailParamReq<LateralSpineParamReq>(scanId, aysId, img, roi),
            "LeftFemur" => _InnerGetDetailParamReq<LeftFemurParamReq>(scanId, aysId, img, roi),
            "OrthopedicHip" => _InnerGetDetailParamReq<OrthopedicHipParamReq>(scanId, aysId, img, roi),
            "OrthopedicKnee" => _InnerGetDetailParamReq<OrthopedicKneeParamReq>(scanId, aysId, img, roi),
            "OrthostaticSpine" => _InnerGetDetailParamReq<OrthostaticSpineParamReq>(scanId, aysId, img, roi),
            "RightFemur" => _InnerGetDetailParamReq<RightFemurParamReq>(scanId, aysId, img, roi),
            "SmallAnimal" => _InnerGetDetailParamReq<SmallAnimalParamReq>(scanId, aysId, img, roi),
            _ => throw new Exception($"unable to parse full-analysis-req, unknown scan type{scanType}")
        };
    }
}