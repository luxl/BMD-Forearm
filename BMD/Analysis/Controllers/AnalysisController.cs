using BMD.Analysis.AnalysisType;
using BMD.Image;
using BMD.Recon;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

namespace BMD.Analysis.Controllers;

public record RoiAysReq
{
    public IImageRoi? ImageRoi;
}

public record ParamAysReq
{
    public IImageRoi? ImageRoi;
    public ImageMask? ImageMask;
}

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

    private async Task<T> _ParseAysReq<T>(Stream stream, CancellationToken token)
    {
        // not using System.Text.Json, it sucks!!!
        var memStream = new MemoryStream();
        await stream.CopyToAsync(memStream, token);
        memStream.Position = 0;
        using var sr = new StreamReader(memStream);
        await using var reader = new JsonTextReader(sr);
        var serializer = new Newtonsoft.Json.JsonSerializer();
        var aysReq = serializer.Deserialize<T>(reader);
        if (aysReq is null)
        {
            throw new Exception("Failed to deserialize request");
        }

        return aysReq;
    }

    // 获取scan的分析状态
    [HttpGet("state/scan-id/{scanId:guid}")]
    public async Task GetAnalysisState(Guid scanId)
    {
        Response.Headers["content-type"] = "application/json; charset=utf-8";
        await using var sw = new StreamWriter(Response.Body);
        var writer = new JsonTextWriter(sw);
        var serializer = new JsonSerializer();
        // get from memory first
        var s = _analysisScheduler.GetAnalysisStateByScanId(scanId);
        if (s is not null)
        {
            serializer.Serialize(writer, s);
            return;
            // return s;
        }
        
        // get from db from not found
        try
        {
            var sdb = await _db.Analysis.ScanAnalyses.Where(sa => sa.ScanId == scanId).SingleAsync();
            var ss = new FullAysSuccessState
            {
                ScanId = sdb.ScanId,
                AnalysisId = sdb.AnalysisId,
                AnalysisDate = default,
                AnalysisResult = null
            };
            serializer.Serialize(writer, ss);
            return;
        }
        catch (Exception e)
        {
            _logger.LogWarning("no analysis fount for scan{ScanId}", scanId);
        }
        
        // return null if both not found
        serializer.Serialize(writer, null);
        return;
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
        var aysReq = await _ParseAysReq<RoiAysReq>(Request.Body, token);

        var req = await GetRoiReqByScan(scanId, analysisId, scanType, aysReq.ImageRoi, token);
        return await _analysisScheduler.StartAnalysis(req);
    }
    
    // 开始bmd参数分析, using signalR may be a better choice
    [HttpPost("{analysisId:guid}/scan/{scanType}/{scanId:guid}/param")]
    public async Task<bool> StartParamAnalysis(Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        var aysReq = await _ParseAysReq<ParamAysReq>(Request.Body, token);

        if (aysReq.ImageRoi is null || aysReq.ImageMask is null)
        {
            throw new Exception("Both image-roi and image-maks must exist to start analysis");
        }
        
        var maskAndRoi = new ImageMaskAndRoi
        {
            ImageMask = aysReq.ImageMask,
            ImageRoi = aysReq.ImageRoi
        };
        var req = await GetParamReqByScan(scanId, analysisId, maskAndRoi, scanType, token);
        return await _analysisScheduler.StartAnalysis(req);
    }
    
    // 结束分析
    [HttpPost("{analysisId:guid}/scan/{scanId:guid}/finish")]
    public async Task EndAnalysis(Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        //todo: end analysis process
    }

    private T _InnerGetDetailFullReq<T>(Guid scanId, Guid aysId, DoubleEnergyImage image) where T: AnalysisRequest, new()
    {
        return new T
        {
            AnalysisId = aysId,
            ScanId = scanId,
            Images = image
        };
    }
    
    private T _InnerGetDetailRoiReq<T>(Guid scanId, Guid aysId, DoubleEnergyImage image, IImageRoi? roi) where T: MaskAndRoiAnalysisRequest, new()
    {
        return new T
        {
            AnalysisId = aysId,
            ScanId = scanId,
            Images = image,
            ImageRoi = roi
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

        return scanType switch
        {
            "AtypicalFemurFracture" => _InnerGetDetailFullReq<AtypicalFemurFractureFullReq>(scanId, aysId, img),
            "BiFemur" => _InnerGetDetailFullReq<BiFemurFullReq>(scanId, aysId, img),
            "Forearm" => _InnerGetDetailFullReq<ForearmFullReq>(scanId, aysId, img),
            "FullBody" => _InnerGetDetailFullReq<FullBodyFullReq>(scanId, aysId, img),
            "Hand" => _InnerGetDetailFullReq<HandFullReq>(scanId, aysId, img),
            "Kid" => _InnerGetDetailFullReq<KidFullReq>(scanId, aysId, img),
            "LateralSpine" => _InnerGetDetailFullReq<LateralSpineFullReq>(scanId, aysId, img),
            "LeftFemur" => _InnerGetDetailFullReq<LeftFemurFullReq>(scanId, aysId, img),
            "OrthopedicHip" => _InnerGetDetailFullReq<OrthopedicHipFullReq>(scanId, aysId, img),
            "OrthopedicKnee" => _InnerGetDetailFullReq<OrthopedicKneeFullReq>(scanId, aysId, img),
            "OrthostaticSpine" => _InnerGetDetailFullReq<OrthostaticSpineFullReq>(scanId, aysId, img),
            "RightFemur" => _InnerGetDetailFullReq<RightFemurFullReq>(scanId, aysId, img),
            "SmallAnimal" => _InnerGetDetailFullReq<SmallAnimalFullReq>(scanId, aysId, img),
            _ => throw new Exception($"unable to parse full-analysis-req, unknown scan type{scanType}")
        };
    }

    private async Task<AnalysisRequest> GetRoiReqByScan(Guid scanId, Guid aysId, string scanType, IImageRoi? roi, CancellationToken token)
    {
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        
        return scanType switch
        {
            "AtypicalFemurFracture" => _InnerGetDetailRoiReq<AtypicalFemurFractureRoiReq>(scanId, aysId, img, roi),
            "BiFemur" => _InnerGetDetailRoiReq<BiFemurRoiReq>(scanId, aysId, img, roi),
            "Forearm" => _InnerGetDetailRoiReq<ForearmRoiReq>(scanId, aysId, img, roi),
            "FullBody" => _InnerGetDetailRoiReq<FullBodyRoiReq>(scanId, aysId, img, roi),
            "Hand" => _InnerGetDetailRoiReq<HandRoiReq>(scanId, aysId, img, roi),
            "Kid" => _InnerGetDetailRoiReq<KidRoiReq>(scanId, aysId, img, roi),
            "LateralSpine" => _InnerGetDetailRoiReq<LateralSpineRoiReq>(scanId, aysId, img, roi),
            "LeftFemur" => _InnerGetDetailRoiReq<LeftFemurRoiReq>(scanId, aysId, img, roi),
            "OrthopedicHip" => _InnerGetDetailRoiReq<OrthopedicHipRoiReq>(scanId, aysId, img, roi),
            "OrthopedicKnee" => _InnerGetDetailRoiReq<OrthopedicKneeRoiReq>(scanId, aysId, img, roi),
            "OrthostaticSpine" => _InnerGetDetailRoiReq<OrthostaticSpineRoiReq>(scanId, aysId, img, roi),
            "RightFemur" => _InnerGetDetailRoiReq<RightFemurRoiReq>(scanId, aysId, img, roi),
            "SmallAnimal" => _InnerGetDetailRoiReq<SmallAnimalRoiReq>(scanId, aysId, img, roi),
            _ => throw new Exception($"unable to parse roi-analysis-req, unknown scan type{scanType}")
        };
    }

    private async Task<AnalysisRequest> GetParamReqByScan(Guid scanId, Guid aysId, ImageMaskAndRoi roi, string scanType, CancellationToken token)
    {
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        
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