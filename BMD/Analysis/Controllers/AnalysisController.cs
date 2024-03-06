using BMD.Activation;
using BMD.Analysis.AnalysisType;
using BMD.Image;
using DataModel;
using DataModel.Types.Scan;
using FSharpPlus.Control;
using LinqToDB;
using MessagePack;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using Storage;
using System.Runtime.InteropServices;
using BMD.Recon;
using System.Reflection;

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
public class AnalysisController(BmdDb db, ImageQueryService imageQueryService, AnalysisScheduler analysisScheduler, ILogger<AnalysisController> logger, IConfiguration config, TenYearFractureAnalysis tenYearFractureAnalysis, IWebHostEnvironment hostEnvironment) : ControllerBase
{
    /*    private async Task<T> _ParseAysReq<T>(Stream stream, CancellationToken token)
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
        }*/
    private record AnalisisMask
    {
        public required Guid MaskId { get; set; }
        public required ImageSchema.ImageShape Shape { get; set; }

    }

    private record AnalisisStatus
    {
        public required string Result { get; set; }
        public required Guid ImageId { get; set; }
        public required string? ImageRoi { get; set; }
        public required AnalisisMask? Mask { get; set; }

    }

    [Obfuscation(Feature = "*dn*+non")]
    private IQueryable<AnalisisStatus> GetAnalisisStatusQuery(Guid scanId)
    {
        return
            from scanResult in db.Scan.ScanResults
            join resultEnergyImage in db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals
                resultEnergyImage.Id
            join image in db.Image.Images on resultEnergyImage.HighEnergyImageId equals image.Id
            join scanAnalysis in db.Analysis.ScanAnalyses on scanResult.Id equals scanAnalysis.ScanId
            join analysisResult in db.Analysis.AnalysisResults on scanAnalysis.AnalysisId equals analysisResult.Id
            let roi = (from imageRoi in db.Image.ImageRois
                       where imageRoi.Id == image.Id
                       select imageRoi.Roi)
            let mask = from imageMask in db.Image.ImageMasks
                       join shape in db.Image.ImageShapes on imageMask.MaskId equals shape.Id
                       where imageMask.ImageId == image.Id
                       select new { imageMask.MaskId, shape }
            where scanResult.Id == scanId
            select new AnalisisStatus
            {
                Result = analysisResult.Result,
                ImageId = image.Id,
                ImageRoi = roi.SingleOrDefault(),
                Mask = mask.SingleOrDefault() == null ? null : new AnalisisMask
                {
                    MaskId = mask.SingleOrDefault()!.MaskId,
                    Shape = mask.SingleOrDefault()!.shape
                }
            };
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
        var s = analysisScheduler.GetAnalysisStateByScanId(scanId);
        if (s is not null)
        {
            await MessagePackSerializer.SerializeAsync(typeof(IAnalysisState), Response.Body, s, MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
            return;
        }

        // get from db from not found
        try
        {

            var result = await GetAnalisisStatusQuery(scanId).SingleAsync(token);
            // not all analysis has mask, and we can not throw exception here
            ImageMask? imageMask = null;
            try
            {
                var storePath = config
                    .GetSection("Storage")
                    .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
                var storeDir = new DirectoryInfo(storePath);
                var blobManager =
                    LocalStorage.Blob.storageManager(
                        new IStorage.StorageManagerEnvironment(dB: db, storageDirectory: storeDir));
                await using var maskBlobStream = await blobManager.Find.FindBinaryDataOnlyAsync(result.Mask.MaskId, token); // need to add using!! or the file won't closed
                var maskBytes = await maskBlobStream.ToArrayAsync(token);
                var maskData = MemoryMarshal.Cast<byte, short>(maskBytes).ToArray();
                imageMask = new ImageMask
                {
                    MaskId = result.Mask.MaskId,
                    Width = result.Mask.Shape.X,
                    Height = result.Mask.Shape.Y,
                    Data = maskData
                };
            }
            catch (Exception e)
            {
                logger.LogWarning("mask not found, it will be empty");
            }


            var roiObj = JsonConvert.DeserializeObject<IImageRoi>(result.ImageRoi == String.Empty ? null : result.ImageRoi);
            var aysResult = JsonConvert.DeserializeObject<IAnalysisResult>(result.Result);

            var sdb = await db.Analysis.ScanAnalyses.Where(sa => sa.ScanId == scanId).SingleAsync(token);
            var ss = new FullAysSuccessState
            {
                ScanId = sdb.ScanId,
                AnalysisId = sdb.AnalysisId,
                AnalysisDate = default,
                ImageMask = imageMask,
                ImageRoi = roiObj,
                AnalysisResult = aysResult
            };
            await MessagePackSerializer.SerializeAsync(typeof(IAnalysisState), Response.Body, ss, MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
            return;
        }
        catch (Exception e)
        {
            logger.LogWarning("get analysis state from db failed: {E} , trace: {T}", e, e.StackTrace);
        }

        // return null if both not found
        await MessagePackSerializer.SerializeAsync(typeof(IAnalysisState), Response.Body, null, MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
    }

    // 开始全部分析
    [ActivationAuthorization]
    [HttpPost("{analysisId:guid}/patient/{patientId:guid}/study/{studyId:guid}/scan/{scanId:guid}/{scanType}/full")]
    public async Task<bool> StartFullAnalysis(Guid patientId, Guid studyId, Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        logger.LogInformation("bmd-ays start");
        //        var json = MessagePackSerializer.ConvertToJson(await Request.Body.ToArrayAsync());

        var aysReq = await MessagePackSerializer.DeserializeAsync<RoiAysReq>(Request.Body,
            MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);

        var scanTypeE = Enum.Parse<ScanType>(scanType);
        var req = await GetFullAysByScan(false, patientId, studyId, scanId, analysisId, scanTypeE, aysReq, token);
        return await analysisScheduler.StartAnalysis(req);
    }

    // 开始全部分析，但是roi部分忽略mask, 参数部分使用mask
    [ActivationAuthorization]
    [HttpPost("{analysisId:guid}/patient/{patientId:guid}/study/{studyId:guid}/scan/{scanId:guid}/{scanType}/full/ignore-mask-for-roi")]
    public async Task<bool> StartFullAysButIgnoreMaskForRoi(Guid patientId, Guid studyId, Guid scanId, Guid analysisId,
        string scanType, CancellationToken token)
    {
        var aysReq = await MessagePackSerializer.DeserializeAsync<RoiAysReq>(Request.Body,
            MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
        var scanTypeE = Enum.Parse<ScanType>(scanType);
        var req = await GetFullAysByScan(true, patientId, studyId, scanId, analysisId, scanTypeE, aysReq, token);
        return await analysisScheduler.StartAnalysis(req);
    }
    
    // 开始roi分析
    [ActivationAuthorization]
    [HttpPost("{analysisId:guid}/patient/{patientId:guid}/study/{studyId:guid}/scan/{scanId:guid}/{scanType}/roi")]
    public async Task<bool> StartRoiAnalysis(Guid patientId, Guid studyId, Guid scanId, Guid analysisId, string scanType, CancellationToken token)
    {
        // var aysReq = await _ParseAysReq<RoiAysReq>(Request.Body, token);
        var aysReq = await MessagePackSerializer.DeserializeAsync<RoiAysReq>(Request.Body,
            MessagePack.Resolvers.ContractlessStandardResolver.Options, cancellationToken: token);
        var scanTypeE = Enum.Parse<ScanType>(scanType);

        var req = await GetRoiReqByScan(patientId, studyId, scanId, analysisId, scanTypeE, aysReq, token);
        return await analysisScheduler.StartAnalysis(req);
    }

    // 开始bmd参数分析, using signalR may be a better choice
    [ActivationAuthorization]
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

        logger.LogInformation($"param ays image-mask is null? {aysReq.ImageMask is null}");
        var scanTypeE = Enum.Parse<ScanType>(scanType);

        var req = await GetParamReqByScan(patientId, studyId, scanId, analysisId, aysReq, scanTypeE, token);
        return await analysisScheduler.StartAnalysis(req);
    }
    
    [ActivationAuthorization]
    [HttpPost("fracture-risk")]
    public async Task<FractureProbability> TenYearFractureAnalysis(FractureAysConfig config)
    {
        return await tenYearFractureAnalysis.CalcFractureProbability(config);
    }

    // 保存分析结果(update or insert db, not insert, at most one analysis per scan),
    // RequestBody中的参数 mask(可能为空), roi, analysis-result
    [ActivationAuthorization]
    [HttpPost("{analysisId:guid}/scan/{scanId:guid}/operator/{operatorId:guid}/save")]
    public async Task SaveAnalysisResult(Guid analysisId, Guid scanId, Guid operatorId, CancellationToken token)
    {
        logger.LogInformation("start saving analysis result for scan: {ScanId}", scanId);
        //delete cached analysis state, because user may modify the result, if we only update DB,
        // the cache will be inconsistent with db, so we just delete the cache
        analysisScheduler.DeleteAnalysisStateByScanId(scanId);
        try
        {
            // await _db.BeginTransactionAsync(token);
            // get image id by scanId
            var query = from scanResult in db.Scan.ScanResults
                        join resultEnergyImage in db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals resultEnergyImage.Id
                        join affine in db.Image.ImageAffines on resultEnergyImage.HighEnergyImageId equals affine.Id
                        join sha in db.Image.ImageShapes on resultEnergyImage.HighEnergyImageId equals sha.Id
                        join image in db.Image.Images on resultEnergyImage.HighEnergyImageId equals image.Id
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
                    DataType = "<i2"
                };
                var xAffine = imageMeta.affine;
                var maskAffine = xAffine with { Id = saveReq.ImageMask.MaskId };
                var maskShape = imageMeta.sha with { Id = saveReq.ImageMask.MaskId };
                var storePath = config
                    .GetSection("Storage")
                    .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
                var storeDir = new DirectoryInfo(storePath);

                Console.WriteLine($"mask id: {maskImage.Id}");
                // delete previous mask first, one image id can only have one mask!!!
                var prevImageMask = await db.Image.ImageMasks.Where(v => v.ImageId == imageId).ToArrayAsync(token);
                var imageManager = LocalStorage.Image.storageManager(
                    new IStorage.StorageManagerEnvironment(dB: db, storageDirectory: storeDir));
                foreach (var imageMask in prevImageMask)
                {
                    try
                    {
                        logger.LogInformation("delete previous mask: {MaskId}", imageMask.MaskId);
                        await imageManager.Delete.DeleteByIdAsync(imageMask.MaskId, token);
                    }
                    catch (Exception e)
                    {
                        logger.LogWarning("delete previous mask error: {E}", e);
                    }

                    await db.Image.ImageMasks.Where(v => v.MaskId == imageMask.MaskId).DeleteAsync(token);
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
                        dB: db,
                        storageDirectory: storeDir
                    ));
                // upload mask, mask image id equals mask id
                var hs = MemoryMarshal.Cast<short, byte>(saveReq.ImageMask.Data.AsSpan()).ToArray();
                await localStorage.SubTodayDateDirectory().SubDirectory("image").Storage.Image.Save.SaveImageAsync(new(
                    imageMeta: new IStorage.Image.ImageMeta(maskImage, maskAffine, maskShape, null),
                    imageBlobParameters: new(
                        dataStream: new MemoryStream(hs),
                        blob: new(
                            id: saveReq.ImageMask.MaskId,
                            blobType: DataModel.Types.Blob.BlobType.HQLImage,
                            description: "ImageMask"
                        )
                    )
                ), new CancellationToken());

                // connect bmd image to its mask image, every bmd image can only have one mask image
                await db.Image.ImageMasks.InsertOrUpdateAsync(() => new ImageSchema.ImageMask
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
            await db.Image.ImageRois.InsertOrUpdateAsync(() => new ImageSchema.ImageRoi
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
            await db.Analysis.Analyses.InsertOrUpdateAsync(() => new AnalysisSchema.Analysis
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

            await db.Analysis.AnalysisResults.InsertOrUpdateAsync(() => new AnalysisSchema.AnalysisResult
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
            await db.Analysis.ScanAnalyses.Where(sa => sa.ScanId == scanId).DeleteAsync(token);
            await db.Analysis.ScanAnalyses.InsertOrUpdateAsync(() => new AnalysisSchema.ScanAnalysis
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
    [ActivationAuthorization]
    [HttpPost("{analysisId:guid}/scan/{scanId:guid}/finish")]
    public async Task EndAnalysis(Guid scanId, Guid analysisId, CancellationToken token)
    {
        analysisScheduler.RemoveCachedStateByScanId(scanId);
        var aysIds = await db.Analysis.ScanAnalyses.Where(v => v.ScanId == scanId).ToArrayAsync(token);
        
        // clean analysis working directory, only in production mode
        if (hostEnvironment.IsProduction())
        {
            var aysPaths = aysIds.Select(v => AnalysisCmdRunner.GetAysWorkPath(v.AnalysisId)) ;
            try
            {
                foreach (var aysPath in aysPaths)
                {
                    Directory.Delete(aysPath, true);
                }
            }
            catch (Exception e)
            {
                throw new Exception("clean analysis dir failed", e);
            }
        }
    }

    private async Task<AnalysisRequest> GetFullAysByScan(bool ignoreMaskForRoi, Guid patientId, Guid studyId, Guid scanId, Guid aysId, ScanType scanType, RoiAysReq rReq, CancellationToken token)
    {
        BmdAndCompositionImage? img = null;
        try
        {
            var scanRecon = await db.Scan.ScanRecons.Where(v => v.ScanId == scanId).SingleAsync(token: token);
            img = await imageQueryService.GetFixedBmdImage(scanRecon.ScanId, scanRecon.ReconId, scanType);
        }
        catch (Exception e)
        {
            Console.WriteLine(e);
        }

        img ??= await imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        // var img = await _imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);
        var simple = new FullAnalysisRequest
        {
            PatientId = patientId,
            StudyId = studyId,
            AnalysisId = aysId,
            ScanId = scanId,
            Images = img,
            ImageRoi = rReq.ImageRoi,
            ImageMask = rReq.ImageMask,
            IgnoreMaskForRoi = ignoreMaskForRoi,
        };

        return scanType switch
        {
            ScanType.AtypicalFemurFracture => new AtypicalFemurFractureFullReq(simple),
            ScanType.LeftForearm => new ForearmFullReq(simple),
            ScanType.RightForearm => new ForearmFullReq(simple),
            ScanType.FullBody => new FullBodyFullReq(simple),
            ScanType.LeftHand => new HandFullReq(simple),
            ScanType.RightHand => new HandFullReq(simple),
            ScanType.Kid => new KidFullReq(simple),
            ScanType.LateralSpine => new LateralSpineFullReq(simple),
            ScanType.LeftFemur => new LeftFemurFullReq(simple),
            ScanType.RightFemur => new RightFemurFullReq(simple),
            ScanType.LeftOrthopedicHip => new OrthopedicHipFullReq(simple),
            ScanType.RightOrthopedicHip => new OrthopedicHipFullReq(simple),
            ScanType.LeftOrthopedicKnee => new OrthopedicKneeFullReq(simple),
            ScanType.RightOrthopedicKnee => new OrthopedicKneeFullReq(simple),
            ScanType.OrthostaticSpine => new OrthostaticSpineFullReq(simple)
            {
                IgnoredSpines = rReq.IgnoredSpines ?? []
            },
            ScanType.SmallAnimal => new SmallAnimalFullReq(simple),
            ScanType.QAPhantom => throw new Exception("QAPhantom scan is only allowed in QA, not normal scan"),
            ScanType.WaterModel => new WaterModelFullReq(simple),
            _ => throw new ArgumentOutOfRangeException(nameof(scanType), scanType, "unknown scanType, new added scan?")
        };
    }

    private async Task<AnalysisRequest> GetRoiReqByScan(Guid patientId, Guid studyId, Guid scanId, Guid aysId, ScanType scanType, RoiAysReq rReq, CancellationToken token)
    {
        var img = await imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);

        var simple = new MaskAndRoiAnalysisRequest
        {
            PatientId = patientId,
            StudyId = studyId,
            AnalysisId = aysId,
            ScanId = scanId,
            Images = img,
            ImageRoi = rReq.ImageRoi,
            ImageMask = rReq.ImageMask
        };

        return scanType switch
        {
            ScanType.AtypicalFemurFracture => new AtypicalFemurFractureRoiReq(simple),
            ScanType.LeftForearm => new ForearmRoiReq(simple),
            ScanType.RightForearm => new ForearmRoiReq(simple),
            ScanType.FullBody => new FullBodyRoiReq(simple),
            ScanType.LeftHand => new HandRoiReq(simple),
            ScanType.RightHand => new HandRoiReq(simple),
            ScanType.Kid => new KidRoiReq(simple),
            ScanType.LateralSpine => new LateralSpineRoiReq(simple),
            ScanType.LeftFemur => new LeftFemurRoiReq(simple),
            ScanType.RightFemur => new RightFemurRoiReq(simple),
            ScanType.LeftOrthopedicHip => new OrthopedicHipRoiReq(simple),
            ScanType.RightOrthopedicHip => new OrthopedicHipRoiReq(simple),
            ScanType.LeftOrthopedicKnee => new OrthopedicKneeRoiReq(simple),
            ScanType.RightOrthopedicKnee => new OrthopedicKneeRoiReq(simple),
            ScanType.OrthostaticSpine => new OrthostaticSpineRoiReq(simple),
            ScanType.SmallAnimal => new SmallAnimalRoiReq(simple),
            ScanType.QAPhantom => throw new Exception("QAPhantom scan is only allowed in QA, not normal scan"),
            ScanType.WaterModel => new WaterModelRoiReq(simple),
            _ => throw new ArgumentOutOfRangeException(nameof(scanType), scanType, "unknown scanType, new added scan?")
        };
    }

    private async Task<AnalysisRequest> GetParamReqByScan(Guid patientId, Guid studyId, Guid scanId, Guid aysId, ParamAysReq pReq, ScanType scanType, CancellationToken token)
    {
        var img = await imageQueryService.GetDoubleEnergyImageByScanId(scanId, token);

        var imageMaskAndRoi = new ImageMaskAndRoi
        {
            ImageMask = pReq.ImageMask,
            ImageRoi = pReq.ImageRoi
        };

        var simple = new BmdParamsAnalysisRequest
        {
            PatientId = patientId,
            StudyId = studyId,
            AnalysisId = aysId,
            ScanId = scanId,
            Images = img,
            ImageMaskAndRoi = imageMaskAndRoi
        };

        return scanType switch
        {
            ScanType.AtypicalFemurFracture => new AtypicalFemurFractureParamReq(simple),
            ScanType.LeftForearm => new ForearmParamReq(simple),
            ScanType.RightForearm => new ForearmParamReq(simple),
            ScanType.FullBody => new FullBodyParamReq(simple),
            ScanType.LeftHand => new HandParamReq(simple),
            ScanType.RightHand => new HandParamReq(simple),
            ScanType.Kid => new KidParamReq(simple),
            ScanType.LateralSpine => new LateralSpineParamReq(simple),
            ScanType.LeftFemur => new LeftFemurParamReq(simple),
            ScanType.RightFemur => new RightFemurParamReq(simple),
            ScanType.LeftOrthopedicHip => new OrthopedicHipParamReq(simple),
            ScanType.RightOrthopedicHip => new OrthopedicHipParamReq(simple),
            ScanType.LeftOrthopedicKnee => new OrthopedicKneeParamReq(simple),
            ScanType.RightOrthopedicKnee => new OrthopedicKneeParamReq(simple),
            ScanType.OrthostaticSpine => new OrthostaticSpineParamReq(simple)
            {
                IgnoredSpines = pReq.IgnoredSpines ?? []
            },
            ScanType.SmallAnimal => new SmallAnimalParamReq(simple),
            ScanType.QAPhantom => throw new Exception("QAPhantom scan is only allowed in QA, not normal scan"),
            ScanType.WaterModel => new WaterModelParamReq(simple),
            _ => throw new ArgumentOutOfRangeException(nameof(scanType), scanType, "unknown scanType, new added scan?")
        };
    }
}