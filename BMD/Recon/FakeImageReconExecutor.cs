using BigGustave;
using BMD.Scan;
using BMDControlClient;
using DataModel;
using DataModel.Types;
using LinqToDB;
using Microsoft.Extensions.FileProviders;
using Parquet;
using Storage;
using System.Reflection;
using DataModel.Types.Scan;

namespace BMD.Recon;

public record SliceInfo
{
    public int TotalSliceCount { get; init; }
    public int CurrentSliceCount { get; init; }
}

public class FakeImageReconExecutor : IReconExecutor
{
    private readonly IRawDataSaver _dataSaver;
    private readonly IServiceProvider _serviceProvider;
    private readonly EmbeddedFileProvider _embeddedFile;
    private readonly Dictionary<string, SliceInfo> _sliceInfos;
    private readonly ILogger<FakeImageReconExecutor> _logger;
    private readonly ((int, int), float[]) _leftFemurData;
    private readonly ((int, int), float[]) _leftFemurTsiData;
    private readonly ((int, int), float[]) _rightFemurData;
    private readonly ((int, int), float[]) _rightFemurTsiData;
    private readonly ((int, int), float[]) _spinData;
    private readonly ((int, int), float[]) _spinTsiData;
    private readonly ((int, int), float[]) _fullbodyData;
    private readonly ((int, int), float[]) _fullbodyTsiData;
    private readonly ((int, int), float[]) _leftForearmData;
    private readonly ((int, int), float[]) _leftForearmTsiData;
    private readonly ((int, int), float[]) _rightForearmData;
    private readonly ((int, int), float[]) _rightForearmTsiData;
    private readonly ((int, int), float[]) _leftHandData;
    private readonly ((int, int), float[]) _leftHandTsiData;    
    private readonly ((int, int), float[]) _rightHandData;
    private readonly ((int, int), float[]) _rightHandTsiData;
    private readonly ((int, int), float[]) _lateralSpineData;
    private readonly ((int, int), float[]) _lateralSpineTsiData;
    private readonly ((int, int), float[]) _orthopedicKneeData;
    private readonly ((int, int), float[]) _orthopedicKneeTsiData;
    private readonly ((int, int), float[]) _leftOrthopedicHipData;
    private readonly ((int, int), float[]) _leftOrthopedicHipTsiData;
    private readonly ((int, int), float[]) _rightOrthopedicHipData;
    private readonly ((int, int), float[]) _rightOrthopedicHipTsiData;
    private readonly ((int, int), float[]) _kidData;
    private readonly ((int, int), float[]) _kidTsiData;
    private readonly ((int, int), float[]) _animalData;
    private readonly ((int, int), float[]) _animalTsiData;
    private int _index = 1;

    public FakeImageReconExecutor(IServiceProvider serviceProvider, ILogger<FakeImageReconExecutor> logger, IRawDataSaver dataSaver)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
        _dataSaver = dataSaver;
        _embeddedFile = new EmbeddedFileProvider(Assembly.GetExecutingAssembly());
        _sliceInfos = new Dictionary<string, SliceInfo>();
        _leftFemurData = GetImage("Resources/FakeImages/left_femur.png");
        _leftFemurTsiData = GetImage("Resources/FakeImages/left_femur_tis.png");
        _rightFemurData = GetImage("Resources/FakeImages/right_femur.png");
        _rightFemurTsiData = GetImage("Resources/FakeImages/right_femur_tis.png");
        _spinData = GetImage("Resources/FakeImages/spine.png");
        _spinTsiData = GetImage("Resources/FakeImages/spine_tis.png");
        _fullbodyData = GetImage("Resources/FakeImages/fullbody.png");
        _fullbodyTsiData = GetImage("Resources/FakeImages/fullbody_tsi.png");
        _leftForearmData = GetImage("Resources/FakeImages/left_forearm.png");
        _leftForearmTsiData = GetImage("Resources/FakeImages/left_forearm_tsi.png");
        _rightForearmData = GetImage("Resources/FakeImages/right_forearm.png");
        _rightForearmTsiData = GetImage("Resources/FakeImages/right_forearm_tsi.png");
        _leftHandData = GetImage("Resources/FakeImages/left_hand.png");
        _leftHandTsiData = GetImage("Resources/FakeImages/left_hand_tis.png");
        _rightHandData = GetImage("Resources/FakeImages/right_hand.png");
        _rightHandTsiData = GetImage("Resources/FakeImages/right_hand_tis.png");
        _lateralSpineData = GetImage("Resources/FakeImages/lateral_spine.png");
        _lateralSpineTsiData = GetImage("Resources/FakeImages/lateral_spine_tis.png");
        _orthopedicKneeData = GetImage("Resources/FakeImages/orthopedic_knee.png");
        _orthopedicKneeTsiData = GetImage("Resources/FakeImages/orthopedic_knee_tis.png");
        _leftOrthopedicHipData = GetImage("Resources/FakeImages/left_orthopedic_hip.png");
        _leftOrthopedicHipTsiData = GetImage("Resources/FakeImages/left_orthopedic_hip_tis.png");
        _rightOrthopedicHipData = GetImage("Resources/FakeImages/right_orthopedic_hip.png");
        _rightOrthopedicHipTsiData = GetImage("Resources/FakeImages/right_orthopedic_hip_tis.png");
        _kidData = GetImage("Resources/FakeImages/kid.png");
        _kidTsiData = GetImage("Resources/FakeImages/kid_tis.png");
        _animalData = GetImage("Resources/FakeImages/mouse.png");
        _animalTsiData = GetImage("Resources/FakeImages/mouse_tis.png");
    }

    public async Task<BmdAndCompositionImage> DoRecon(IEnumerable<RawImageData> rowData, Guid reconId, ScanContext scanContext)
    {
        // if (_index < 5 || (_index > 15 && _index < 20))
        // {
        //     _index++;
        //     throw new Exception("recon failed on purpose");
        // }
        //
        // _index++;
        // save scan data to temp folder
        var path = Path.Join(Path.GetTempPath(), "bmd-raw");
        if (!Directory.Exists(path))
        {
            Directory.CreateDirectory(path);
        }

        var filePath = Path.Join(path, $"fake-{reconId}.parquet");
        var isAppend = File.Exists(filePath);
        await using (var stream = File.Open(filePath, FileMode.OpenOrCreate))
        {
            using (var writer = await ParquetWriter.CreateAsync(_dataSaver.Schema, stream, append:isAppend))
            {
                await _dataSaver.SaveOneRowRawData(rowData, writer);
            }
        }
        
        // create a work folder for recon
        var workDir = Utils.GenerateReconWorkDir(reconId, true);
        if (!Directory.Exists(workDir))
        {
            Directory.CreateDirectory(workDir);
        }
        
        _logger.LogInformation("do recon with id {E}", reconId);
        var key = reconId.ToString();
        var total = 0;
        var current = 0;
        if (_sliceInfos.ContainsKey(key))
        {
            total = _sliceInfos[key].TotalSliceCount;
            current = _sliceInfos[key].CurrentSliceCount + 1;
            _sliceInfos[key] = new SliceInfo
            {
                TotalSliceCount = total,
                CurrentSliceCount = current
            };

            var otherKeys = _sliceInfos.Where(k => k.Key != key).Select(k => k.Key);
            foreach (var otherKey in otherKeys)
            {
                _sliceInfos.Remove(otherKey);
            }
        }
        else
        {
            total = (int)Math.Floor(scanContext.ScanParam.ScanLength / 64) + 1;
            current = 0;
            _sliceInfos.Add(key, new SliceInfo
            {
                TotalSliceCount = total,
                CurrentSliceCount = current
            });
        }

        var scanType = scanContext.ScanParam.ScanType;
        var templateData = scanType switch
        {
            "LeftFemur" => _leftFemurData,
            "RightFemur" or "BiFemur" => _rightFemurData,
            "OrthostaticSpine" => _spinData,
            "WaterModel" => _spinData,
            "FullBody" => _fullbodyData,
            "LeftForearm" => _leftForearmData,
            "RightForearm" => _rightForearmData,
            "LeftHand" => _leftHandData,
            "RightHand" => _rightHandData,
            "LateralSpine" => _lateralSpineData,
            "OrthopedicKnee" or "LeftOrthopedicKnee" or "RightOrthopedicKnee" => _orthopedicKneeData,
            "OrthopedicHip" or "LeftOrthopedicHip" => _leftOrthopedicHipData,
            "RightOrthopedicHip" => _rightOrthopedicHipData,
            "SmallAnimal" => _animalData,
            "Kid" => _kidData,
            _ => _rightFemurData
        };
        var highImage = GetReconImageFromData2(templateData, total, current, scanContext);


        var tsiTemplateData = scanType switch
        {
            "LeftFemur" => _leftFemurTsiData,
            "RightFemur" or "BiFemur" => _rightFemurTsiData,
            "OrthostaticSpine" => _spinTsiData,
            "WaterModel" => _spinTsiData,
            "FullBody" => _fullbodyTsiData,
            "LeftForearm" => _leftForearmTsiData,
            "RightForearm" => _rightForearmTsiData,
            "LeftHand" => _leftHandTsiData,
            "RightHand" => _rightHandTsiData,
            "LateralSpine" => _lateralSpineTsiData,
            "OrthopedicKnee" or "LeftOrthopedicKnee" or "RightOrthopedicKnee" => _orthopedicKneeTsiData,
            "OrthopedicHip" or "LeftOrthopedicHip" => _leftOrthopedicHipTsiData,
            "RightOrthopedicHip" => _rightOrthopedicHipTsiData,
            "SmallAnimal" => _animalTsiData,
            "Kid" => _kidTsiData,
            _ => _rightFemurTsiData
        };
        var lowImage = GetReconImageFromData2(tsiTemplateData, total, current, scanContext);


        return new BmdAndCompositionImage
        {
            ScanId = Guid.Parse(scanContext.ScanParam.ScanId),
            Low = lowImage,
            High = highImage,
            BmdImage = highImage,
            CompositionImage = lowImage
        };
    }

    public ((Guid, ScanContext), BmdAndCompositionImage) MergeNewRowImage(((Guid, ScanContext), BmdAndCompositionImage) pre, ((Guid, ScanContext), BmdAndCompositionImage) curr)
    {
        return curr;
        // return MergeDoubleEnergyImage(pre, curr);
    }

    private ReconImage MergeBmdImage(ReconImage pre, ReconImage curr)
    {
        var preAffine = pre.ImageMeta.Affine;
        var currAffine = curr.ImageMeta.Affine;

        var preShape = pre.ImageMeta.Shape;
        var currShape = curr.ImageMeta.Shape;

        var newMeta = new IStorage.Image.ImageMeta(
            curr.ImageMeta.Image,
            currAffine with
            {
                M33 = preAffine.M33 + currAffine.M33,
                M34 = preAffine.M34 + currAffine.M33 / 2,
                M41 = 0,
                M42 = 0,
                M43 = 0,
                M44 = 1
            },
            new ImageSchema.ImageShape
            {
                Id = curr.ImageMeta.Image.Id,
                X = currShape.X,
                Y = currShape.Y,
                Z = (ushort)(preShape.Z + currShape.Z)
            },
            pre.ImageMeta.Scale
        );

        var newData = new float[pre.ImageData.Length + curr.ImageData.Length];
        Buffer.BlockCopy(pre.ImageData, 0, newData, 0, pre.ImageData.Length * sizeof(float));
        Buffer.BlockCopy(curr.ImageData, 0, newData, pre.ImageData.Length * sizeof(float), curr.ImageData.Length * sizeof(float));
        //
        // pre.ImageData.CopyTo(newData, 0);
        // curr.ImageData.CopyTo(newData, pre.ImageData.Length);

        return new ReconImage
        {
            ImageMinMax = new ImageMinMax
            {
                Min = 0,
                Max = 300
            },
            ImageMeta = newMeta,
            ImageData = newData
        };
    }

    private (Guid, BmdAndCompositionImage) MergeDoubleEnergyImage((Guid, BmdAndCompositionImage) preT, (Guid, BmdAndCompositionImage) currT)
    {
        var (_, pre) = preT;
        var (currReconId, curr) = currT;
        var bmdImg = MergeBmdImage(pre.BmdImage, curr.BmdImage);
        var tsuImg = MergeBmdImage(pre.CompositionImage, curr.CompositionImage);

        var newImg = new BmdAndCompositionImage
        {
            ScanId = curr.ScanId,
            Low = tsuImg,
            High = bmdImg,
            BmdImage = bmdImg,
            CompositionImage = tsuImg
        };
        return (currReconId, newImg);
    }

    private int GetScanDirection(ScanType scanType)
    {
        return Scan.Utils.IsHeadToFootScan(scanType) switch
        {
            true => 1,
            _ => -1,
        };
    }

    private ReconImage GetReconImageFromData2(((int, int), float[]) templateData, int total, int current,
        ScanContext scanContext)
    {
        var ((rowCount, colCount), grayImage) = templateData;
        var actualTotal = total > rowCount ? rowCount : total;
        var lineCount = rowCount / actualTotal;
        var begin = current * lineCount * colCount;
        var length = lineCount * colCount;
        float[] actualData = (new ReadOnlySpan<float>(grayImage)).Slice(0, begin + length).ToArray();
        // if (GetScanDirection(scanContext.ScanParam.ScanType) < 0)
        // {
        //     actualData = new short[begin + length];
        //     for (int i = 0; i < current; i++)
        //     {
        //         var newBegin = i * lineCount * colCount;
        //         var newLength = lineCount * colCount;
        //         var tmp = (new ReadOnlySpan<short>(grayImage)).Slice(grayImage.Length - (newBegin + newLength), newLength).ToArray();
        //         tmp.CopyTo(actualData, newLength * i);
        //     }
        //     
        //     // _logger.LogInformation("begin index: {}, total: {}", grayImage.Length - (begin + length), grayImage.Length);
        //     // actualData = (new ReadOnlySpan<short>(grayImage)).Slice(grayImage.Length - (begin + length), begin + length).ToArray();
        // }
        // else
        // {
        //     actualData = (new ReadOnlySpan<short>(grayImage)).Slice(0, begin + length).ToArray();
        // }
        // var actualData = (new ReadOnlySpan<short>(grayImage)).Slice(0, begin + length).ToArray();
        var finalData = new float[grayImage.Length];
        _logger.LogInformation("actual data length: {L}", actualData.Length);
        actualData.CopyTo(finalData, 0);
        
        var imageId = Guid.NewGuid();
        var shape = CalcShape(scanContext, imageId, colCount, rowCount);
        var affine = CalcAffine(scanContext, imageId);
        var meta = new IStorage.Image.ImageMeta(
            new ImageSchema.Image
            {
                Id = imageId,
                DataType = "<f4"
            },
            affine,
            shape,
            null
        );
        var imageData = finalData;
        return new ReconImage
        {
            ImageMinMax = new ImageMinMax
            {
                Min = 0,
                Max = 300
            },
            ImageMeta = meta,
            ImageData = imageData,
        };
        // var scanType = Enum.Parse<ScanType>(scanContext.ScanParam.ScanType);
        // return scanType switch
        // {
        //     ScanType.Kid or ScanType.FullBody or ScanType.SmallAnimal or ScanType.LeftForearm or ScanType.RightForearm => new ReconImage
        //     {
        //         ImageMeta = meta,
        //         ImageData = imageData,
        //     },
        //     _ => FlipImage(new ReconImage
        //     {
        //         ImageMeta = meta,
        //         ImageData = imageData,
        //     })
        // };
    }
    
    private ReconImage FlipImage(ReconImage originImage)
    {
        var originData = originImage.ImageData;
        var rowNum = originImage.ImageMeta.Shape.Z;
        var colNum = originImage.ImageMeta.Shape.X;
        
        var flipped = new ushort[rowNum, colNum];
        Buffer.BlockCopy(originData, 0, flipped, 0, originData.Length * sizeof(short));

        for (int i = 0; i < rowNum/2; i++)
        {
            for (int j = 0; j < colNum; j++)
            {
                (flipped[i, j], flipped[rowNum - 1 - i, j]) = (flipped[rowNum - 1 - i, j], flipped[i, j]);
            }
        }
        Buffer.BlockCopy(flipped, 0, originImage.ImageData, 0, originData.Length * sizeof(short));
        return originImage;
    }

    private ReconImage GetReconImageFromData(((int, int), float[]) templateData, int total, int current, ScanContext scanContext)
    {
        var ((rowCount, colCount), grayImage) = templateData;
        Console.WriteLine($"row: {rowCount}, col: {colCount}");
        var actualTotal = total > rowCount ? rowCount : total;
        var lineCount = rowCount / actualTotal;
        var begin = current * lineCount * colCount;
        var length = lineCount * colCount;
        var actualData = (new ReadOnlySpan<float>(grayImage)).Slice(begin, length).ToArray();


        var imageId = Guid.NewGuid();
        var shape = CalcShape(scanContext, imageId, colCount, lineCount);
        var affine = CalcAffine(scanContext, imageId);
        var meta = new IStorage.Image.ImageMeta(
            new ImageSchema.Image
            {
                Id = imageId,
                DataType = DataModel.Types.Image.DataType.SmallEndianInt16.GetEnumDisplayName()
            },
            affine,
            shape,
            null
        );
        var imageData = actualData;
        var reconImage = new ReconImage
        {
            ImageMinMax = new ImageMinMax
            {
                Min = 0,
                Max = 300
            },
            ImageMeta = meta,
            ImageData = imageData
        };
        return reconImage;
    }

    private ((int, int), float[]) GetImage(string path)
    {
        using var stream = _embeddedFile.GetFileInfo(path).CreateReadStream();
        var png = Png.Open(stream);
        var luminImage = new float[png.Width * png.Height];
        for (int h = 0; h < png.Height; h++)
        {
            for (int w = 0; w < png.Width; w++)
            {
                var pixel = png.GetPixel(w, h);
                luminImage[h * png.Width + w] = Rgb2Gray.GetGrayValue(pixel);
            }
        }

        return ((png.Height, png.Width), luminImage);
    }

    private async Task<string> GetScanType(Guid scanId)
    {
        using var scope = _serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
        var scan = await db.Scan.Scans.Where(s => s.Id == scanId).SingleAsync();
        return scan.ScanType;
    }

    private ImageSchema.ImageAffine CalcAffine(ScanContext scanContext, Guid imgId)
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
        affine.M11 = (float)scanContext.ScanParam.ScanWidth;
        affine.M22 = 1;
        // affine.M33 = DetectorFactors.Length;
        affine.M33 = (float)scanContext.ScanParam.ScanLength;

        affine.M14 = (float)(scanContext.RowScanResult.ArmStartPos + scanContext.RowScanResult.ArmEndPos) / 2;
        affine.M24 = 800;
        // affine.M34 = (float)scanContext.RowScanResult.TablePos;
        affine.M34 = (float)(affine.M33 / 2.0);

        return affine;
    }

    private ImageSchema.ImageShape CalcShape(ScanContext scanContext, Guid imgId, int x, int z)
    {
        var shape = new ImageSchema.ImageShape
        {
            Id = imgId,
            X = (ushort)x,
            Y = 1,
            Z = (ushort)z
        };

        return shape;
    }
}

static class Rgb2Gray
{
    const double rY = 0.212655;
    const double gY = 0.715158;
    const double bY = 0.072187;

    // Inverse of sRGB "gamma" function. (approx 2.2)
    private static double inv_gam_sRGB(int ic)
    {
        double c = ic / 255.0;
        if (c <= 0.04045)
            return c / 12.92;
        else
            return Math.Pow(((c + 0.055) / (1.055)), 2.4);
    }

    // sRGB "gamma" function (approx 2.2)
    static short gam_sRGB(double v)
    {
        if (v <= 0.0031308)
            v *= 12.92;
        else
            v = 1.055 * Math.Pow(v, 1.0 / 2.4) - 0.055;
        return (short)(v * 255 + 0.5);
    }

    // GRAY VALUE ("brightness")
    private static short Gray(int r, int g, int b)
    {
        return gam_sRGB(
            rY * inv_gam_sRGB(r) +
            gY * inv_gam_sRGB(g) +
            bY * inv_gam_sRGB(b)
        );
    }

    public static short GetGrayValue(Pixel pixel)
    {
        return Gray(pixel.R, pixel.G, pixel.B);
    }
}