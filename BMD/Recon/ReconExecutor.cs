using BMD.Scan;
using BMDControlClient;
using DataModel;
using Newtonsoft.Json;
using Parquet;
using Storage;
using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using BMD.QualityAssurance;
using DataModel.Types.Scan;
using LinqToDB;
using Microsoft.Extensions.FileProviders;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.Processing;

namespace BMD.Recon;

public record RawDataConfig
{
    public required string DataPath { get; init; }
    public required string TableDataPath { get; init; }
}

public record CollimatorConfig
{
    public double Height { get; init; }
    public double WindowLen { get; init; }
    public double WindowWidth { get; init; }
}

public record GeometryConfig
{
    public CollimatorConfig Collimator { get; init; }
    public double TableH { get; init; }
    public double DetectorH { get; init; }
}

public record FovConfig
{
    public double Length { get; init; }
    public double Width { get; init; }
}

public record ImgConfig
{
    public string DataPath { get; init; }
}

public record ResultConfig
{
    public string MetaPath { get; init; }
    public ImgConfig ImageBMD { get; init; }
    public ImgConfig ImageTSU { get; init; }
    public ImgConfig ImageFat { get; init; }
    public ImgConfig ImageLean { get; init; }
}

public record FullBodyPngConfig
{
    public string BoneImg { get; init; }
    public string TissueImg { get; init; }
    public string TsuPerFatImg { get; init; }
    public string BoneTsuImg { get; init; }
}

public record FullBodyResultConfig: ResultConfig
{
    public FullBodyPngConfig FullBodyImg { get; init; }
}

public record OriginPoint
{
    public double X { get; init; }
    public double Y { get; init; }
}

public record ScanCurrentAndSpeed
{
    public double Current { get; init; }
    public double Speed { get; init; }
}

public record ReconConfig
{
    public string ScanId { get; init; }
    public required string ScanType { get; init; }
    public string ReconId { get; init; }
    public RawDataConfig RawData { get; init; }
    public required ScanCurrentAndSpeed Scan {get; init; }
    public GeometryConfig Geometry { get; init; }
    public required OriginPoint Origin { get; init; }
    public FovConfig FOV { get; init; }
    public ResultConfig Result { get; init; }
}

public record InnerShape
{
    public int X { get; init; }
    public int Y { get; init; }
}

public record InnerPixelSize
{
    public float X { get; init; }
    public float Y { get; init; }
}

public record InnerMeta
{
    public string Type { get; init; }
    public InnerShape Shape { get; init; }
    public InnerPixelSize PixelSize { get; init; }
    public double ScaleBone { get; init; }
    public double ScaleTissue { get; init; }
}

public record InnerImgThreshold
{
    public double Vmin { get; init; }
    public double Vmax { get; init; }
}

public record ReconResultMeta
{
    public Guid ScanId { get; init; }
    public Guid ReconId { get; init; }
    public InnerMeta Meta { get; init; }
    public InnerImgThreshold? BoneThreshold { get; init; }
    public InnerImgThreshold? TissueThreshold { get; init; }
}



public class ReconExecutor(
    IServiceProvider serviceProvider,
    ILogger<FakeImageReconExecutor> logger,
    IRawDataSaver dataSaver) : IReconExecutor
{
    private bool IsFileInUseGeneric(string path)
    {
        try
        {
            using var stream = File.OpenRead(path);
        }
        catch (IOException)
        {
            return true;
        }
        return false;
    }

    private async Task WaitUntilFileIsReleased(string path)
    {
        if (!File.Exists(path))
        {
            return;
        }
        var count = 50;
        while (count > 0)
        {
            if (IsFileInUseGeneric(path))
            {
                count--;
                await Task.Delay(TimeSpan.FromMicroseconds(100));
                continue;
            }
            return;
        }

        throw new TimeoutException($"File {path} is in use");
    }
    
    public async Task<BmdAndCompositionImage> DoRecon(IEnumerable<RawImageData> rowData, Guid reconId,
        ScanContext scanContext)
    {
        // save scan data to temp folder
        var path = Path.Join(Path.GetTempPath(), "bmd-raw");
        if (!Directory.Exists(path))
        {
            Directory.CreateDirectory(path);
        }
        var rawDataPath = Path.Join(path, $"{reconId}.parquet");
        await WaitUntilFileIsReleased(rawDataPath);
        
        var isAppend = File.Exists(rawDataPath);
        await using (var stream = File.Open(rawDataPath, FileMode.OpenOrCreate))
        {
            using (var writer = await ParquetWriter.CreateAsync(dataSaver.Schema, stream, append: isAppend))
            {
                await dataSaver.SaveOneRowRawData(rowData, writer);
            }
        }

        // create a work folder for recon
        var workDir = Utils.GenerateReconWorkDir(reconId);
        if (!Directory.Exists(workDir))
        {
            Directory.CreateDirectory(workDir);
        }

        // 根据扫描的电流和X方向速度，获取床位数据模式
        var tableDataMode =
            QualityAssurance.Utils.GetTableDataScanCurrentAndSpeedByScanParam(scanContext.ScanParam.TubeCurrent,
                scanContext.ScanParam.RowScanPositions[0].XSpeed);
        await WriteDefaultTableDataIfNotExist(tableDataMode);

        // generate config for recon
        var bmdImgId = Guid.NewGuid();
        var tsuImgId = Guid.NewGuid();
        var fatId = Guid.NewGuid();
        var leanId = Guid.NewGuid();
        var metaPath = Path.Join(workDir, $"meta-{reconId}");
        var bmdImgPath = Path.Join(workDir, $"bmd-img-{bmdImgId}");
        var tsuImgPath = Path.Join(workDir, $"tsu-img-{tsuImgId}");
        var resultConfig = Enum.Parse<ScanType>(scanContext.ScanParam.ScanType) switch
        {
            ScanType.FullBody => new FullBodyResultConfig
            {
                MetaPath = metaPath,
                ImageBMD = new ImgConfig { DataPath = bmdImgPath },
                ImageTSU = new ImgConfig { DataPath = tsuImgPath },
                ImageFat = new ImgConfig { DataPath = Path.Join(workDir, $"fat-img-{fatId}") },
                ImageLean = new ImgConfig { DataPath = Path.Join(workDir, $"lean-img-{leanId}") },
                FullBodyImg = new FullBodyPngConfig
                {
                    BoneImg = Path.Join(workDir, "bone.png"),
                    TissueImg = Path.Join(workDir, "tissue.png"),
                    TsuPerFatImg = Path.Join(workDir, "tsu-per-fat.png"),
                    BoneTsuImg = Path.Join(workDir, "bone-tsu.png")
                }
            },
            _ => new ResultConfig
            {
                MetaPath = metaPath,
                ImageBMD = new ImgConfig
                {
                    DataPath = bmdImgPath
                },
                ImageTSU = new ImgConfig
                {
                    DataPath = tsuImgPath
                },
                ImageFat = new ImgConfig { DataPath = Path.Join(workDir, $"fat-img-{fatId}") },
                ImageLean = new ImgConfig { DataPath = Path.Join(workDir, $"lean-img-{leanId}") },
            },
        };
        
        var config = _generateReconConfig(reconId, scanContext, tableDataMode, rawDataPath, resultConfig);
        var configPath = Path.Join(workDir, "recon-config.json");

        // call recon program, handling recon exception
        var reconResult = await _doRecon(workDir, config, configPath);
        if (!reconResult.IsSucceed())
        {
            throw new Exception($"bmd recon failed with err: {reconResult.OutputMessage}");
        }

        // read recon result
        var resultMeta = await _readJson<ReconResultMeta>(metaPath);
        var rr = resultMeta with { Meta = resultMeta.Meta with { Shape = new InnerShape
            {
                X = resultMeta.Meta.Shape.Y,
                Y = resultMeta.Meta.Shape.X
            }
        } };
        var bmdImg = await _readReconImage(bmdImgPath, rr, bmdImgId, scanContext, true);
        var tsuImg = await _readReconImage(tsuImgPath, rr, tsuImgId, scanContext, false);
        // 读取高低能图，这里有一个假设，高能图的路径是在骨密度图上加".1"后缀，低能图的路径是在体成分图上加“.2”后缀
        // 我知道这样子做很丑，先这样吧，也是为了迁就算法要加的功能（要是算法的骨密度图比较好，就不需要高低能图了）
        // 高低能图不一定存在，需要考虑这种情况
        ReconImage? highImg = null;
        ReconImage? lowImg = null;
        
        var highId = Guid.NewGuid();
        var lowId = Guid.NewGuid();
        var highPath = bmdImgPath + ".1";
        var lowPath = tsuImgPath + ".2";
        if (File.Exists(highPath))
        {
            highImg = await _readReconImage(highPath, rr, highId, scanContext, true, true);
        }
        if (File.Exists(lowPath))
        {
            lowImg = await _readReconImage(lowPath, rr, lowId, scanContext, false, true);
        }
        
        var fatImg = await _readReconImage(resultConfig.ImageFat.DataPath, rr, fatId, scanContext, false, true);
        var leanImg = await _readReconImage(resultConfig.ImageLean.DataPath, rr, leanId, scanContext, false, true);
        
        // read extra images for full body scan
        FullBodyExtraImage? extraImage = null;
        if (resultConfig is FullBodyResultConfig bodyResultConfig)
        {
            extraImage = new FullBodyExtraImage
            {
                // FatImage = fatImg,
                // LeanImage = leanImg,
                BonePng = new PngImage
                {
                    Id = Guid.NewGuid(),
                    Data = await ReadAndFlipPngImage(bodyResultConfig.FullBodyImg.BoneImg)
                } ,
                TissuePng = new PngImage
                {
                    Id = Guid.NewGuid(),
                    Data = await ReadAndFlipPngImage(bodyResultConfig.FullBodyImg.TissueImg)
                },
                TsuPerFatPng = new PngImage
                {
                    Id = Guid.NewGuid(),
                    Data = await ReadAndFlipPngImage(bodyResultConfig.FullBodyImg.TsuPerFatImg)
                },
                BoneTsuPng = new PngImage
                {
                    Id = Guid.NewGuid(),
                    Data = await ReadAndFlipPngImage(bodyResultConfig.FullBodyImg.BoneTsuImg)
                }
            };
        }
        
        return new BmdAndCompositionImage
        {
            ScanId = Guid.Parse(scanContext.ScanParam.ScanId),
            BmdImage = bmdImg,
            CompositionImage = tsuImg,
            HighImg = highImg,
            LowImg = lowImg,
            FatImg = fatImg,
            LeanImg = leanImg,
            FullBodyExtraImage = extraImage
        };
    }
    
    private async Task<byte[]> ReadAndFlipPngImage(string path)
    {
        var img = await SixLabors.ImageSharp.Image.LoadAsync(path);
        img.Mutate(x => x.Flip(FlipMode.Horizontal));
        img.Mutate(x => x.Flip(FlipMode.Vertical));
        await using var ms = new MemoryStream();
        await img.SaveAsPngAsync(ms);
        return ms.ToArray();
    }

    public ((Guid, ScanContext), BmdAndCompositionImage) MergeNewRowImage(((Guid, ScanContext), BmdAndCompositionImage) pre, ((Guid, ScanContext), BmdAndCompositionImage) curr)
    {
        // the recon program will merge image for us, so just return it
        return curr;
    }

    private async Task<ProcessExitResult> _doRecon(string workDir, ReconConfig config, string configPath)
    {
        await _writeConfig(config, configPath);

        var args = $"bmd-recon \"{configPath}\""; // must add \" to avoid space in path
        var processPath = Utils.ReconProgramPath();
        return await _startAndWaitProcessExit(workDir, processPath, args);
    }

    private OriginPoint _getReconOriginPoint(ScanContext scanContext)
    {
        var scanType = Enum.Parse<ScanType>(scanContext.ScanParam.ScanType);
        return Scan.Utils.IsHeadToFootScan(scanType) switch
        {   
            true => new OriginPoint
            {
                X = scanContext.ScanParam.RowScanPositions.Last().XEndPos < scanContext.ScanParam.RowScanPositions.Last().XStartPos ? 
                    scanContext.ScanParam.RowScanPositions.Last().XEndPos: scanContext.ScanParam.RowScanPositions.Last().XStartPos,
                Y = scanContext.ScanParam.RowScanPositions.Last().YPos
            },
            _ => new OriginPoint
            {
                X = scanContext.ScanParam.RowScanPositions.First().XEndPos,
                Y = scanContext.ScanParam.RowScanPositions.First().YPos
            },
        };
    }

    private async Task WriteDefaultTableDataIfNotExist(TableDataScanCurrentAndSpeed tableDataMode)
    {
        var f = new FileInfo(QualityAssurance.Utils.LatestQaTableDataPath(tableDataMode));
        if (f is { Exists: true, Length: > 0 })
        {
            return;
        }
        logger.LogWarning("Table data not found, try get from DB...");
        await using var db = serviceProvider.CreateScope().ServiceProvider.GetRequiredService<BmdDb>();
        try
        {
            // 根据tableDataMode，从数据库中获取最新的table data
            var latest = tableDataMode switch
            {
                TableDataScanCurrentAndSpeed.Current1_25Speed50 => await db.QualityAssurance.QaTableScanResults
                    .OrderByDescending(v => v.EndDate).Select(v => v.DataBinCurrent125Speed50).SingleOrDefaultAsync(),
                TableDataScanCurrentAndSpeed.Current1_25Speed150 => await db.QualityAssurance.QaTableScanResults
                    .OrderByDescending(v => v.EndDate).Select(v => v.DataBinCurrent125Speed150).SingleOrDefaultAsync(),
                TableDataScanCurrentAndSpeed.Current0_625Speed50 => await db.QualityAssurance.QaTableScanResults
                    .OrderByDescending(v => v.EndDate).Select(v => v.DataBinCurrent0625Speed50).SingleOrDefaultAsync(),
                TableDataScanCurrentAndSpeed.Current0_625Speed150 => await db.QualityAssurance.QaTableScanResults
                    .OrderByDescending(v => v.EndDate).Select(v => v.DataBinCurrent0625Speed150).SingleOrDefaultAsync(),
                _ => throw new ArgumentOutOfRangeException(nameof(tableDataMode), tableDataMode, null)
            };
            
            if (latest is null)
            {
                logger.LogWarning("table data not found in DB, fallback to default table-data");
                await WriteFallbackTableData(tableDataMode);
                return;
            }
            logger.LogInformation("using table data queried from DB");
            var targetPath = QualityAssurance.Utils.LatestQaTableDataPath(tableDataMode);
            await using var targetStream = File.Create(targetPath);
            await targetStream.WriteAsync(latest);
        }
        catch (Exception e)
        {
            throw new Exception("write default table data failed", e);
        }

    }

    private async Task WriteFallbackTableData(TableDataScanCurrentAndSpeed tableDataMode)
    {
        var embedFile = new EmbeddedFileProvider(Assembly.GetExecutingAssembly());
        var targetPath = QualityAssurance.Utils.LatestQaTableDataPath(tableDataMode);
        await using var targetStream = File.Create(targetPath);
        await using var src = tableDataMode switch
        {
            TableDataScanCurrentAndSpeed.Current1_25Speed50 => embedFile.GetFileInfo("Resources/table-data-1_25-50.s").CreateReadStream(),
            TableDataScanCurrentAndSpeed.Current1_25Speed150 => embedFile.GetFileInfo("Resources/table-data-1_25-150.s").CreateReadStream(),
            TableDataScanCurrentAndSpeed.Current0_625Speed50 => embedFile.GetFileInfo("Resources/table-data-0_625-50.s").CreateReadStream(),
            TableDataScanCurrentAndSpeed.Current0_625Speed150 => embedFile.GetFileInfo("Resources/table-data-0_625-150.s").CreateReadStream(),
            _ => throw new ArgumentOutOfRangeException(nameof(tableDataMode), tableDataMode, null)
        };
        await src.CopyToAsync(targetStream);
    }

    private ReconConfig _generateReconConfig(Guid reconId, ScanContext scanContext, TableDataScanCurrentAndSpeed tableDataMode,string rawDataPath, ResultConfig resultConfig)
    {
        return new ReconConfig
        {
            ScanId = scanContext.ScanParam.ScanId,
            ScanType = scanContext.ScanParam.ScanType,
            ReconId = reconId.ToString(),
            RawData = new RawDataConfig
            {
                DataPath = rawDataPath,
                TableDataPath = QualityAssurance.Utils.LatestQaTableDataPath(tableDataMode)
            },
            Scan = new ScanCurrentAndSpeed
            {
                Current = scanContext.ScanParam.TubeCurrent,
                Speed = scanContext.ScanParam.RowScanPositions[0].XSpeed
            },
            Geometry = new GeometryConfig
            {
                Collimator = new CollimatorConfig
                {
                    Height = 190,
                    WindowLen = 14,
                    WindowWidth = 1
                },
                TableH = 250,
                DetectorH = 870
            },
            FOV = new FovConfig
            {
                // Length  = 400,
                // Width = 600
                Length = scanContext.ScanParam.ScanLength,
                Width = scanContext.ScanParam.ScanWidth
            },
            Result = resultConfig,
            Origin = _getReconOriginPoint(scanContext),
        };
    }

    private static async Task _writeConfig<T>(T config, string configPath)
    {
        await using var stream = File.Open(configPath, FileMode.Create);
        await using var sw = new StreamWriter(stream);
        await using var writer = new JsonTextWriter(sw);
        var serializer = new JsonSerializer();
        serializer.Serialize(writer, config);
        await writer.FlushAsync();
    }

    private record ProcessExitResult
    {
        public int Code { get; init; }
        public string? OutputMessage { get; init; }

        public bool IsSucceed()
        {
            return Code == 0;
        }
    }
    
    private async Task<ProcessExitResult> _startAndWaitProcessExit(string workDir, string processPath, string args)
    {
        // var workDir1 = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
        var process = new ProcessStartInfo(processPath)
        {
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            WorkingDirectory = Path.GetDirectoryName(processPath),
            Arguments = args
        };
        var p = Process.Start(process);
        var errMsg = await p.StandardOutput.ReadToEndAsync();
        var x = await p.StandardError.ReadToEndAsync();
        errMsg += x;
        await p.WaitForExitAsync();
        return new ProcessExitResult
        {
            Code = p.ExitCode,
            OutputMessage = errMsg
        };
    }

    private ImageMinMax FindMinMax(float[] image)
    {
        double min = image[0];
        double max = image[0];
        foreach (var v in image)
        {
            if (v < min && v != 0)
            {
                min = v;
            }

            if (v > max)
            {
                max = v;
            }
        }

        return new ImageMinMax
        {
            Min = min,
            Max = max
        };
    }

    private async Task<ReconImage> _readReconImage(string imgPath, ReconResultMeta resultMeta, Guid imgId, ScanContext scanContext, bool isBmdImg, bool isHighLow = false)
    {
        var imageData = await _readResultBin(imgPath);
        // if meta's min-max is null, or it is high-low image, then recalculate it; or just use meta value
        ImageMinMax minMax;
        if (isHighLow || resultMeta.TissueThreshold is null || resultMeta.BoneThreshold is null)
        {
            minMax = FindMinMax(imageData);
        }
        else
        {
            minMax = new ImageMinMax
            {
                Min = isBmdImg ? resultMeta.BoneThreshold.Vmin : resultMeta.TissueThreshold.Vmin,
                Max = isBmdImg ? resultMeta.BoneThreshold.Vmax : resultMeta.TissueThreshold.Vmax
            };
        }
        

        // generate IStorage.Image.ImageMeta
        var meta = new IStorage.Image.ImageMeta(new ImageSchema.Image
        {
            Id = imgId,
            DataType = resultMeta.Meta.Type
        },
            _calcAffine(scanContext, imgId, resultMeta.Meta), new ImageSchema.ImageShape
            {
                Id = imgId,
                X = (ushort)resultMeta.Meta.Shape.X,
                Y = 1,
                Z = (ushort)resultMeta.Meta.Shape.Y
            },
            new ImageSchema.ImageScale
            {
                Id = imgId,
                Scale = isBmdImg ? resultMeta.Meta.ScaleBone : resultMeta.Meta.ScaleTissue
            }
            );
        var scanType = Enum.Parse<ScanType>(scanContext.ScanParam.ScanType);
        return scanType switch
        {
            ScanType.LeftForearm => VerticalFlipImage(new ReconImage
            {
                ImageMinMax = minMax,
                ImageMeta = meta,
                ImageData = imageData,
            }),
            ScanType.RightForearm => HorizonFlipImage(new ReconImage
            {
                ImageMinMax = minMax,
                ImageMeta = meta,
                ImageData = imageData,
            }),
            ScanType.RightHand=> new ReconImage
            {
                ImageMinMax = minMax,
                ImageMeta = meta,
                ImageData = imageData,
            },
            _ => VerticalFlipImage(HorizonFlipImage(new ReconImage
            {
                ImageMinMax = minMax,
                ImageMeta = meta,
                ImageData = imageData,
            }))
        };
    }

    private ReconImage VerticalFlipImage(ReconImage originImage)
    {
        var originData = originImage.ImageData;
        var rowNum = originImage.ImageMeta.Shape.Z;
        var colNum = originImage.ImageMeta.Shape.X;
        
        var flipped = new float[rowNum, colNum];
        Buffer.BlockCopy(originData, 0, flipped, 0, originData.Length * sizeof(float));

        for (int i = 0; i < rowNum/2; i++)
        {
            for (int j = 0; j < colNum; j++)
            {
                (flipped[i, j], flipped[rowNum - 1 - i, j]) = (flipped[rowNum - 1 - i, j], flipped[i, j]);
            }
        }
        Buffer.BlockCopy(flipped, 0, originImage.ImageData, 0, originData.Length * sizeof(float));
        return originImage;
    }

    private ReconImage HorizonFlipImage(ReconImage originImage)
    {
        var originData = originImage.ImageData;
        var rowNum = originImage.ImageMeta.Shape.Z;
        var colNum = originImage.ImageMeta.Shape.X;
        
        var flipped = new float[rowNum, colNum];
        Buffer.BlockCopy(originData, 0, flipped, 0, originData.Length * sizeof(float));

        for (int i = 0; i <  colNum/2; i++)
        {
            for (int j = 0; j < rowNum; j++)
            {
                (flipped[j, i], flipped[j, colNum - 1 - i]) = (flipped[j, colNum - 1 - i], flipped[j, i]);
            }
        }
        Buffer.BlockCopy(flipped, 0, originImage.ImageData, 0, originData.Length * sizeof(float));
        return originImage;
    }
    
    private int GetScanDirection(string scanType)
    {
        return scanType switch
        {   
            "FullBody" or "SmallAnimal" or "LeftForearm" or "LeftHand"  => 1,
            _ => -1,
        };
    }

    private ImageSchema.ImageAffine _calcAffine(ScanContext scanContext, Guid imgId, InnerMeta innerMeta)
    {
        var affine = new ImageSchema.ImageAffine
        {
            Id = imgId,
            M11 = 0,
            M12 = 0,
            M13 = 0,
            M14 = 0,
            M21 = 0,
            M22 = 0,
            M23 = 0,
            M24 = 0,
            M31 = 0,
            M32 = 0,
            M33 = 0,
            M34 = 0,
            M41 = 0,
            M42 = 0,
            M43 = 0,
            M44 = 1
        };

        affine.M11 = innerMeta.Shape.X * innerMeta.PixelSize.X;
        affine.M22 = 1;
        affine.M33 = innerMeta.Shape.Y * innerMeta.PixelSize.Y;

        affine.M14 = (float)(scanContext.RowScanResult.ArmStartPos + scanContext.RowScanResult.ArmEndPos) / 2;
        affine.M24 = 800;
        affine.M34 = (float)(affine.M33 / 2.0);

        return affine;
    }

    private async Task<float[]> _readResultBin(string binPath)
    {
        await using var stream = File.OpenRead(binPath);
        using var outStream = new MemoryStream();
        await stream.CopyToAsync(outStream);
        outStream.Position = 0;
        var x = new ReadOnlyMemory<byte>(outStream.ToArray());
        return MemoryMarshal.Cast<byte, float>(x.Span).ToArray();
    }

    private async Task<T> _readJson<T>(string resultPath)
    {
        await using var stream = File.OpenRead(resultPath);
        var dec = new JsonSerializer();
        using var sr = new StreamReader(stream);
        await using var reader = new JsonTextReader(sr);
        var r = dec.Deserialize<T>(reader);
        if (r is null)
        {
            throw new Exception($"deserialize recon json error, path is {resultPath}");
        }
        return r;
    }
}