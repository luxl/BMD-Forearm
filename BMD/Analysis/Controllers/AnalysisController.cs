using System.Runtime.InteropServices;
using BMD.Analysis.AnalysisType;
using BMD.Image;
using BMD.Recon;
using DataModel;
using LinqToDB;
using MessagePack;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using Parquet.Rows;
using Storage;

namespace BMD.Analysis.Controllers;

public record RoiAysReq
{
    public IImageRoi? ImageRoi;
    public ImageMask? ImageMask;
    public string[]? IgnoredSpines { get; init; }
}

public record ParamAysReq
{
    public IImageRoi? ImageRoi;
    public ImageMask? ImageMask;
    public string[]? IgnoredSpines { get; init; }
}

public record SaveAysResultReq
{
    public IImageRoi? ImageRoi;
    public ImageMask? ImageMask;
    public IAnalysisResult AnalysisResult;
}

[ApiController]
[Route("/api/analysis")]
public class AnalysisController: ControllerBase
{
    private readonly ILogger<AnalysisController> _logger;
    private readonly BmdDb _db;
    private readonly ImageQueryService _imageQueryService;
    private readonly AnalysisScheduler _analysisScheduler;
    private readonly IConfiguration _config;
    private readonly TenYearFractureAnalysis _tenYearFractureAnalysis;

    public AnalysisController(BmdDb db, ImageQueryService imageQueryService, AnalysisScheduler analysisScheduler, ILogger<AnalysisController> logger, IConfiguration config, TenYearFractureAnalysis tenYearFractureAnalysis)
    {
        _db = db;
        _imageQueryService = imageQueryService;
        _analysisScheduler = analysisScheduler;
        _logger = logger;
        _config = config;
        _tenYearFractureAnalysis = tenYearFractureAnalysis;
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
    public async Task GetAnalysisState(Guid scanId, CancellationToken token)
    {
        Response.Headers.ContentType = "application/stream";
        // because writing to response should be async, but newtonsoft json has no async api and 
        // System.Text.Json currently(.NET 7) not as powerful as newtonsoft json, so using memoryStream is a trade-off
        using var stream = new MemoryStream();
        Response.Headers["content-type"] = "application/json; charset=utf-8";
        await using var sw = new StreamWriter(stream);
        var writer = new JsonTextWriter(sw);
        var serializer = new JsonSerializer();
        // get from memory first
        var s = _analysisScheduler.GetAnalysisStateByScanId(scanId);
        if (s is not null)
        {
            await MessagePackSerializer.SerializeAsync(typeof(IAnalysisState), Response.Body, s, MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
            return;
        }
        
        // get from db from not found
        try
        {
            var query = from scanResult in _db.Scan.ScanResults
                join resultEnergyImage in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals
                    resultEnergyImage.Id
                join image in _db.Image.Images on resultEnergyImage.HighEnergyImageId equals image.Id
                join scanAnalysis in _db.Analysis.ScanAnalyses on scanResult.Id equals scanAnalysis.ScanId
                join analysisResult in _db.Analysis.AnalysisResults on scanAnalysis.AnalysisId equals analysisResult.Id
                let roi = (from imageRoi in _db.Image.ImageRois
                    where imageRoi.Id == image.Id
                    select imageRoi.Roi)
                let mask = from imageMask in _db.Image.ImageMasks
                    join shape in _db.Image.ImageShapes on imageMask.MaskId equals shape.Id 
                    where imageMask.ImageId == image.Id
                    select new {imageMask.MaskId, shape} 
                where scanResult.Id == scanId
                select new { Result = analysisResult.Result, ImageId = image.Id, ImageRoi = roi.SingleOrDefault(), Mask = mask.SingleOrDefault() };
            var x = await query.ToArrayAsync(token);
            var result = await query.SingleAsync(token);

            // not all analysis has mask, and we can not throw exception here
            ImageMask? imageMask = null;
            try
            {
                var storePath = _config
                    .GetSection("Storage")
                    .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
                var storeDir = new DirectoryInfo(storePath);
                var blobManager =
                    LocalStorage.Blob.storageManager(
                        new IStorage.StorageManagerEnvironment(dB: _db, storageDirectory: storeDir));
                var maskBlobStream = await blobManager.Find.FindBinaryDataOnlyAsync(result.Mask.MaskId, token);
                var maskBytes = await maskBlobStream.ToArrayAsync(token);
                var maskData = MemoryMarshal.Cast<byte, short>(maskBytes).ToArray();
                imageMask = new ImageMask
                {
                    MaskId = result.Mask.MaskId,
                    Width = result.Mask.shape.X,
                    Height = result.Mask.shape.Y,
                    Data = maskData
                };
            }
            catch (Exception e)
            {
                _logger.LogWarning("mask not found, it will be empty");
            }


            var roiObj = JsonConvert.DeserializeObject<IImageRoi>(result.ImageRoi == String.Empty ? null : result.ImageRoi);
            var aysResult = JsonConvert.DeserializeObject<IAnalysisResult>(result.Result);
            
            var sdb = await _db.Analysis.ScanAnalyses.Where(sa => sa.ScanId == scanId).SingleAsync(token);
            var ss = new FullAysSuccessState
            {
                ScanId = sdb.ScanId,
                AnalysisId = sdb.AnalysisId,
                AnalysisDate = default,
                ImageMask = imageMask,
                ImageRoi = roiObj,
                AnalysisResult = aysResult
            };
            await MessagePackSerializer.SerializeAsync(typeof(IAnalysisState), Response.Body, ss ,MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
            return;
        }
        catch (Exception e)
        {
            _logger.LogWarning("get analysis state from db failed: {E}", e);
        }
        
        // return null if both not found
        await MessagePackSerializer.SerializeAsync(typeof(IAnalysisState), Response.Body, null,MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
    }
    
    // 开始全部分析
    [HttpPost("{analysisId:guid}/patient/{patientId:guid}/study/{studyId:guid}/scan/{scanId:guid}/{scanType}/full")]
    public async Task<bool> StartFullAnalysis(Guid patientId, Guid studyId, Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        _logger.LogInformation("bmd-ays start");
//        var json = MessagePackSerializer.ConvertToJson(await Request.Body.ToArrayAsync());

        var aysReq = await MessagePackSerializer.DeserializeAsync<RoiAysReq>(Request.Body,
            MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
        var req = await GetFullAysByScan(patientId, studyId, scanId, analysisId, scanType, aysReq, token);
        return await _analysisScheduler.StartAnalysis(req);
    }
    
    // 开始roi分析
    [HttpPost("{analysisId:guid}/patient/{patientId:guid}/study/{studyId:guid}/scan/{scanId:guid}/{scanType}/roi")]
    public async Task<bool> StartRoiAnalysis(Guid patientId, Guid studyId, Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        // var aysReq = await _ParseAysReq<RoiAysReq>(Request.Body, token);
        var aysReq = await MessagePackSerializer.DeserializeAsync<RoiAysReq>(Request.Body,
            MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);

        var req = await GetRoiReqByScan(patientId, studyId, scanId, analysisId, scanType, aysReq, token);
        return await _analysisScheduler.StartAnalysis(req);
    }
    
    // 开始bmd参数分析, using signalR may be a better choice
    [HttpPost("{analysisId:guid}/patient/{patientId:guid}/study/{studyId:guid}/scan/{scanType}/{scanId:guid}/param")]
    public async Task<bool> StartParamAnalysis(Guid patientId, Guid studyId, Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        // var aysReq = await _ParseAysReq<ParamAysReq>(Request.Body, token);
        var aysReq = await MessagePackSerializer.DeserializeAsync<ParamAysReq>(Request.Body,
            MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);

        if (aysReq.ImageRoi is null)
        {
            throw new Exception("image-roi must exist to start analysis");
        }
        
        _logger.LogInformation($"param ays image-mask is null? {aysReq.ImageMask is null}");
        var req = await GetParamReqByScan(patientId, studyId, scanId, analysisId, aysReq, scanType, token);
        return await _analysisScheduler.StartAnalysis(req);
    }

    [HttpPost("fracture-risk")]
    public async Task<FractureProbability> TenYearFractureAnalysis(FractureAysConfig config)
    {
        return await _tenYearFractureAnalysis.CalcFractureProbability(config);
    }
    
    // 保存分析结果(update or insert db, not insert, at most one analysis per scan),
    // RequestBody中的参数 mask(可能为空), roi, analysis-result
    [HttpPost("{analysisId:guid}/scan/{scanId:guid}/operator/{operatorId:guid}/save")]
    public async Task SaveAnalysisResult(Guid analysisId, Guid scanId, Guid operatorId, CancellationToken token)
    {
        _logger.LogInformation("start saving analysis result for scan: {}", scanId);
        //delete cached analysis state, because user may modify the result, if we only update DB,
        // the cache will be inconsistent with db, so we just delete the cache
        _analysisScheduler.DeleteAnalysisStateByScanId(scanId);
        try
        {
            // await _db.BeginTransactionAsync(token);
            // get image id by scanId
            var query = from scanResult in _db.Scan.ScanResults 
                join resultEnergyImage in _db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals resultEnergyImage.Id
                join affine in _db.Image.ImageAffines on resultEnergyImage.HighEnergyImageId equals affine.Id
                join sha in _db.Image.ImageShapes on resultEnergyImage.HighEnergyImageId equals sha.Id
                join image in _db.Image.Images on resultEnergyImage.HighEnergyImageId equals image.Id
                where scanResult.Id == scanId
                select new { image, affine, sha };
            var imageMeta = await query.SingleAsync(token);
            var imageId = imageMeta.image.Id;
            Console.WriteLine($"image id: {imageId}");
            
            // 参考 StartParamAnalysis 方法中的方式，通过MessagePack读取到对应的值，将其插入到数据库中
            var saveReq = await MessagePackSerializer.DeserializeAsync<SaveAysResultReq>(Request.Body,
                MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
            
            // mask
            if (saveReq.ImageMask is not null)
            {
                // upload mask first
                // mask meta is the same as its image meta
                var maskImage = new ImageSchema.Image
                {
                    Id = saveReq.ImageMask.MaskId,
                    DataType = imageMeta.image.DataType
                };
                var xAffine = imageMeta.affine;
                var maskAffine = xAffine with { Id = saveReq.ImageMask.MaskId };
                var maskShape = imageMeta.sha with { Id = saveReq.ImageMask.MaskId };
                var storePath = _config
                    .GetSection("Storage")
                    .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
                var storeDir = new DirectoryInfo(storePath);
                
                Console.WriteLine($"mask id: {maskImage.Id}");
                // delete previous mask first, one image id can only have one mask!!!
                var prevImageMask = await _db.Image.ImageMasks.Where(v => v.ImageId == imageId).ToArrayAsync(token);
                var imageManager = LocalStorage.Image.storageManager(
                    new IStorage.StorageManagerEnvironment(dB: _db, storageDirectory: storeDir));
                foreach (var imageMask in prevImageMask)
                {
                    try
                    {
                        _logger.LogInformation("delete previous mask: {}", imageMask.MaskId);
                        await imageManager.Delete.DeleteByIdAsync(imageMask.MaskId, token);
                    }
                    catch (Exception e)
                    {
                        _logger.LogWarning("delete previous mask error: {}", e);
                    }

                    await _db.Image.ImageMasks.Where(v => v.MaskId == imageMask.MaskId).DeleteAsync(token);
                }
                
                // var hasPreviousMask = await _db.Image.ImageMasks.AnyAsync(m => m.MaskId == saveReq.ImageMask.MaskId, token);
                // if (hasPreviousMask)
                // {
                //     Console.WriteLine("has previous mask");
                //     try
                //     {
                //          var imageManager = LocalStorage.Image.storageManager(
                //             new IStorage.StorageManagerEnvironment(dB: _db, storageDirectory: storeDir));
                //          await imageManager.Delete.DeleteByIdAsync(saveReq.ImageMask.MaskId, token);
                //     }
                //     catch (Exception e)
                //     {
                //         _logger.LogWarning("delete previous mask error");
                //     }
                //     Console.WriteLine("previous mask deleted");
                // }
                
                var localStorage = new LocalStorage.LocalStorage(
                    new(
                        dB: _db,
                        storageDirectory: storeDir
                    ));
                // upload mask, mask image id equals mask id
                var hs = MemoryMarshal.Cast<short, byte>(saveReq.ImageMask.Data.AsSpan()).ToArray();
                await localStorage.SubTodayDateDirectory().SubDirectory("image").Storage.Image.Save.SaveImageAsync(new(
                    imageMeta: new IStorage.Image.ImageMeta(maskImage, maskAffine, maskShape),
                    imageBlobParameters: new(
                        dataStream: new MemoryStream(hs),
                        blob: new(
                            id: saveReq.ImageMask.MaskId,
                            blobType: DataModel.Types.Blob.BlobType.HQLImage,
                            description: "ImageMask"
                        )
                    )
                ), new CancellationToken());

                await _db.Image.ImageMasks.InsertOrUpdateAsync(() => new ImageSchema.ImageMask
                {
                    MaskId = saveReq.ImageMask.MaskId,
                    ImageId = imageId
                }, prev => new ImageSchema.ImageMask
                {
                    MaskId = saveReq.ImageMask.MaskId,
                    ImageId = imageId
                }, token);
            }
            
            // roi
            Console.WriteLine($"roi kind: {saveReq.ImageRoi.Kind}");
            var roiJson = JsonConvert.SerializeObject(saveReq.ImageRoi);
            await _db.Image.ImageRois.InsertOrUpdateAsync(() => new ImageSchema.ImageRoi
            {
                Id = imageId,
                RoiType = "Test",
                Roi = roiJson
            }, prev => new ImageSchema.ImageRoi
            {
                Id = imageId,
                RoiType = prev.RoiType,
                Roi = roiJson
            }, token);
            
            // result
            Console.WriteLine($"result kind: {saveReq.AnalysisResult.Kind}");
            var rJson = JsonConvert.SerializeObject(saveReq.AnalysisResult);
            await _db.Analysis.Analyses.InsertOrUpdateAsync(() => new AnalysisSchema.Analysis
            {
                Id = analysisId,
                OperatorId = operatorId,
                Type = "Test"
            }, prev => new AnalysisSchema.Analysis
            {
                Id = prev.Id,
                OperatorId = operatorId,
                Type = prev.Type
            }, token);
            
            await _db.Analysis.AnalysisResults.InsertOrUpdateAsync(() => new AnalysisSchema.AnalysisResult
            {
                Id = analysisId,
                Result = rJson
            },
            prev => new AnalysisSchema.AnalysisResult
            {
                Id = prev.Id,
                Result = rJson
            }, token);
            
            //if scan id already exist, delete old analysis and then add new one
            await _db.Analysis.ScanAnalyses.Where(sa => sa.ScanId == scanId).DeleteAsync(token);
            await _db.Analysis.ScanAnalyses.InsertOrUpdateAsync(() => new AnalysisSchema.ScanAnalysis
            {
                AnalysisId = analysisId,
                ScanId = scanId,
            }, prev => new AnalysisSchema.ScanAnalysis
            {
                AnalysisId = prev.AnalysisId,
                ScanId = scanId
            }, token);

            // await _db.CommitTransactionAsync(token);
        }
        catch (Exception e)
        {
            // await _db.DisposeTransactionAsync();
            throw new Exception("save analysis result to database failed", e);
        }

    }
    
    // 结束分析
    [HttpPost("{analysisId:guid}/scan/{scanId:guid}/finish")]
    public async Task EndAnalysis(Guid scanId, Guid analysisId, CancellationToken token)
    {
        _analysisScheduler.RemoveCachedStateByScanId(scanId);
    }

    private T _InnerGetDetailFullReq<T>(Guid patientId, Guid studyId, Guid scanId, Guid aysId, BmdAndCompositionImage image, RoiAysReq rReq) where T: FullAnalysisRequest, new()
    {
        if(typeof(T).Equals(typeof(OrthostaticSpineFullReq)))
        {
#pragma warning disable CS8603 // 可能返回 null 引用。
            return new OrthostaticSpineFullReq
            {
                PatientId = patientId,
                StudyId = studyId,
                AnalysisId = aysId,
                ScanId = scanId,
                Images = image,
                ImageRoi = rReq.ImageRoi,
                ImageMask = rReq.ImageMask,
                IgnoredSpines = rReq.IgnoredSpines ?? []
            } as T;
#pragma warning restore CS8603 // 可能返回 null 引用。
        }


        return new T
        {
            PatientId = patientId,
            StudyId = studyId,
            AnalysisId = aysId,
            ScanId = scanId,
            Images = image,
            ImageRoi = rReq.ImageRoi,
            ImageMask = rReq.ImageMask
        };
    }
    
    private T _InnerGetDetailRoiReq<T>(Guid patientId, Guid studyId, Guid scanId, Guid aysId, BmdAndCompositionImage image, RoiAysReq rReq) where T: MaskAndRoiAnalysisRequest, new()
    {
        return new T
        {
            PatientId = patientId,
            StudyId = studyId,
            AnalysisId = aysId,
            ScanId = scanId,
            Images = image,
            ImageRoi = rReq.ImageRoi,
            ImageMask = rReq.ImageMask
        };
    }
    
    private T _InnerGetDetailParamReq<T>(Guid patientId, Guid studyId, Guid scanId, Guid aysId, BmdAndCompositionImage image, ParamAysReq pReq) where T: BmdParamsAnalysisRequest, new()
    {
        var imageMaskAndRoi = new ImageMaskAndRoi
        {
            ImageMask = pReq.ImageMask,
            ImageRoi = pReq.ImageRoi
        };

        if (typeof(T).Equals(typeof(OrthostaticSpineParamReq)))
        {
#pragma warning disable CS8603 // 可能返回 null 引用。
            return new OrthostaticSpineParamReq
            {
                PatientId = patientId,
                StudyId = studyId,
                AnalysisId = aysId,
                ScanId = scanId,
                Images = image,
                ImageMaskAndRoi = imageMaskAndRoi,
                IgnoredSpines = pReq.IgnoredSpines ?? []
            } as T;
#pragma warning restore CS8603 // 可能返回 null 引用。
        }

        return new T
        {
            PatientId = patientId,
            StudyId = studyId,
            AnalysisId = aysId,
            ScanId = scanId,
            Images = image,
            ImageMaskAndRoi = imageMaskAndRoi
        };
    }
    
    private async Task<AnalysisRequest> GetFullAysByScan(Guid patientId, Guid studyId, Guid scanId, Guid aysId, string scanType, RoiAysReq rReq, CancellationToken token)
    {
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        T GetResult<T>() where T : FullAnalysisRequest, new()
        {
            return _InnerGetDetailFullReq<T>(patientId, studyId, scanId, aysId, img, rReq);
        }

        return scanType switch
        {
            "AtypicalFemurFracture" => GetResult<AtypicalFemurFractureFullReq>(),
            "BiFemur" => GetResult<AtypicalFemurFractureFullReq>(),
            "Forearm" => GetResult<ForearmFullReq>(),
            "FullBody" => GetResult<FullBodyFullReq>(),
            "Hand" => GetResult<HandFullReq>(),
            "Kid" => GetResult<KidFullReq>(),
            "LateralSpine" => GetResult<LateralSpineFullReq>(),
            "LeftFemur" => GetResult<LeftFemurFullReq>(),
            "OrthopedicHip" => GetResult<OrthopedicHipFullReq>(),
            "OrthopedicKnee" => GetResult<OrthopedicKneeFullReq>(),
            "OrthostaticSpine" => GetResult<OrthostaticSpineFullReq>(),
            "RightFemur" => GetResult<RightFemurFullReq>(),
            "SmallAnimal" => GetResult<SmallAnimalFullReq>(),
            _ => throw new Exception($"unable to parse full-analysis-req, unknown scan type{scanType}")
        };
    }

    private async Task<AnalysisRequest> GetRoiReqByScan(Guid patientId, Guid studyId, Guid scanId, Guid aysId, string scanType, RoiAysReq rReq, CancellationToken token)
    {
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        T GetResult<T>() where T : MaskAndRoiAnalysisRequest, new()
        {
            return _InnerGetDetailRoiReq<T>(patientId, studyId, scanId, aysId, img, rReq);
        }


        return scanType switch
        {
            "AtypicalFemurFracture" => GetResult<AtypicalFemurFractureRoiReq>(),
            "BiFemur" => GetResult<BiFemurRoiReq>(),
            "Forearm" => GetResult<ForearmRoiReq>(),
            "FullBody" => GetResult<FullBodyRoiReq>(),
            "Hand" => GetResult<HandRoiReq>(),
            "Kid" => GetResult<KidRoiReq>(),
            "LateralSpine" => GetResult<LateralSpineRoiReq>(),
            "LeftFemur" => GetResult<LeftFemurRoiReq>(),
            "OrthopedicHip" => GetResult<OrthopedicHipRoiReq>(),
            "OrthopedicKnee" => GetResult<OrthopedicKneeRoiReq>(),
            "OrthostaticSpine" => GetResult<OrthostaticSpineRoiReq>(),
            "RightFemur" => GetResult<RightFemurRoiReq>(),
            "SmallAnimal" => GetResult<SmallAnimalRoiReq>(),
            _ => throw new Exception($"unable to parse roi-analysis-req, unknown scan type{scanType}")
        };
    }

    private async Task<AnalysisRequest> GetParamReqByScan(Guid patientId, Guid studyId, Guid scanId, Guid aysId, ParamAysReq pReq, string scanType, CancellationToken token)
    {
        var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);

        T GetResult<T>() where T : BmdParamsAnalysisRequest, new()
        {
            return _InnerGetDetailParamReq<T>(patientId, studyId, scanId, aysId, img, pReq);
        }

        return scanType switch
        {
            "AtypicalFemurFracture" => GetResult<AtypicalFemurFractureParamReq>(),
            "BiFemur" => GetResult<BiFemurParamReq>(),
            "Forearm" => GetResult<ForearmParamReq>(),
            "FullBody" => GetResult<FullBodyParamReq>(),
            "Hand" => GetResult<HandParamReq>(),
            "Kid" => GetResult<KidParamReq>(),
            "LateralSpine" => GetResult<LateralSpineParamReq>(),
            "LeftFemur" => GetResult<LeftFemurParamReq>(),
            "OrthopedicHip" => GetResult<OrthopedicHipParamReq>(),
            "OrthopedicKnee" => GetResult<OrthopedicKneeParamReq>(),
            "OrthostaticSpine" => GetResult<OrthostaticSpineParamReq>(),
            "RightFemur" => GetResult<RightFemurParamReq>(),
            "SmallAnimal" => GetResult<SmallAnimalParamReq>(),
            _ => throw new Exception($"unable to parse full-analysis-req, unknown scan type{scanType}")
        };
    }
}