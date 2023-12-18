/*using BMDControlClient;
using DataModel;
using DataModel.Types;
using Microsoft.OpenApi.Extensions;
using Storage;

namespace BMD.Recon;

public class MockReconExecutor: IReconExecutor
{
    private byte _idx = 20;
    
    public async Task<BmdAndCompositionImage> DoRecon(IEnumerable<RawImageData> rowData, Guid reconId, ScanContext scanContext)
    {
        Console.WriteLine("do recon");
        await Task.Delay(TimeSpan.FromMilliseconds(1000));

        _idx++;
        if (_idx > 30)
        {
            _idx = 20;
        }
        
        var highImageId = Guid.NewGuid();
        var shape = CalcShape(scanContext, highImageId);
        var affine = CalcAffine(scanContext, highImageId);
        var highEnergyMeta = new IStorage.Image.ImageMeta(
            new ImageSchema.Image
            {
                Id = highImageId,
                DataType = DataModel.Types.Image.DataType.SmallEndianInt16.GetEnumDisplayName()
            },
            affine,
            shape
        );
        var highEnergyData = new short[shape.X * shape.Z];
        for (int i = 0; i < shape.Z; i++)
        {
            for (int j = 0; j < shape.X; j++)
            {
                highEnergyData[i * shape.X + j] = (short)(_idx * _idx);
            }
        }

        var highImage = new ReconImage
        {
            ImageMeta = highEnergyMeta,
            ImageData = highEnergyData
        };
        
        var lowImageId = Guid.NewGuid();
        var lowAffine = affine with { Id = lowImageId };
        var lowShape = shape with { Id = lowImageId };
        var lowEnergyMeta = new IStorage.Image.ImageMeta(
            new ImageSchema.Image
            {
                Id = lowImageId,
                DataType = DataModel.Types.Image.DataType.SmallEndianInt16.GetEnumDisplayName()
            },
            lowAffine, 
            lowShape
        );
        var lowEnergyData = new short[shape.X * shape.Z];
        for (int i = 0; i < shape.Z; i++)
        {
            var x = _idx - 9;
            for (int j = 0; j < shape.X; j++)
            {
                lowEnergyData[i * shape.X + j] = (short)(x * x);
            }
        }

        var lowImage = new ReconImage
        {
            ImageMeta = lowEnergyMeta,
            ImageData = lowEnergyData
        };
        
        Console.WriteLine("do recon done");

        return new BmdAndCompositionImage
        {
            ScanId = Guid.Parse(scanContext.ScanParam.ScanId),
            BmdImage = highImage,
            CompositionImage = lowImage
        };
    }

    public BmdAndCompositionImage MergeNewRowImage(BmdAndCompositionImage pre, BmdAndCompositionImage curr)
    {
        throw new NotImplementedException();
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
        affine.M33 = DetectorFactors.Length;

        affine.M14 = (float)(scanContext.RowScanResult.ArmStartPos + scanContext.RowScanResult.ArmEndPos) / 2;
        affine.M24 = 800;
        affine.M34 = (float)scanContext.RowScanResult.TablePos;

        return affine;
    }

    private ImageSchema.ImageShape CalcShape(ScanContext scanContext, Guid imgId)
    {
        var shape = new ImageSchema.ImageShape
        {
            Id = imgId,
            X = (ushort)(Math.Floor(Math.Abs((scanContext.RowScanResult.ArmEndPos - scanContext.RowScanResult.ArmStartPos)) / DetectorFactors.Width) + 1),
            Y = 1,
            Z = 64
        };
        
        return shape;
    }
}*/