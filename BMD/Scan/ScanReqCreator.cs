using System.Collections;
using System.Collections.Concurrent;
using BMD.DeviceControl;
using BMD.Recon;
using BMDControlClient;
using DataModel.Types.Scan;

namespace BMD.Scan;

public record Position(double X, double Y);

public record PositionDelta
{
    public double DeltaX { get; init; }
    public double DeltaY { get; init; }
}
public class ScanReqCreator(FullBodyDeviceControl deviceControl, ILogger<ScanReqCreator> logger, IReconExecutor reconExecutor)
{
    // used to cache the start position of scan, it will be updated when scan start, all length unit is mm.
    private readonly ConcurrentDictionary<Guid, Position> _scanStartPositions = new();
    
    public IList<RowScanPosition> GenerateRowScanPositions(Position startPos, Guid scanId, ScanType scanType, double length, 
        double width, double xSpeed, double ySpeed)
    {
        // insert startPos if not exist in cache(which means it is the first scan of this scan id)
        if (!_scanStartPositions.ContainsKey(scanId))
        {
            _scanStartPositions.TryAdd(scanId, startPos);
        }

        var isSimulator = reconExecutor switch
        {
            FakeImageReconExecutor => true,
            _ => false
        };

        var scanDirection = GetYScanDirection(scanType);
        var pos = _scanStartPositions[scanId];
        // 激光灯位置与射线位置不重合，假设的是重合的，所以这里需要坐标转换，-60, +25
        var preStartPos = new Position(Y: pos.Y -60, X: pos.X + 25);

        var rowScanPositions = new List<RowScanPosition>();
        var leftScanLength = length;
        var rowMiddleX = preStartPos.X;
        var rowMiddleY = preStartPos.Y;
        var rowIndex = 0;
        var isFullBodyScan = scanType switch
        {
            ScanType.FullBody => true,
            _ => false
        };
        const int step = 12;
        var xMax = isFullBodyScan ? 650 : 640; // 速度模式有刹车距离，不能直接使用最大值
        var xMin = isFullBodyScan ? 0 : 10;
        const int yMax = 1949;
        const int yMin = 1;
        while (leftScanLength > 0)
        {
            var sign = (rowIndex % 2 == 0) switch
            {
                true => 1,
                _ => -1
            };

            // can not scan more than we can
            var xStartPos = rowMiddleX + width / 2.0 * sign;
            if (!isSimulator && (xStartPos < xMin || xStartPos > xMax))
            {
                throw new Exception($"X扫描起始范围超出限制：{xStartPos}, 请尝试将激光灯向病床中心移动或者减小扫描宽度");
            }
            var xEndPos = rowMiddleX + width / 2.0 * (-sign);
            if (!isSimulator && (xEndPos < xMin ||  xEndPos > xMax))
            {
                throw new Exception($"X扫描结束范围超出限制：{xEndPos}, 请尝试将激光灯向病床中心移动或者减小扫描宽度");
            }
            var yPos = rowMiddleY;
            if (!isSimulator && yPos is < yMin or > yMax)
            {
                logger.LogWarning("scan plan length is more than we can do, won't create it");
                break;
            }
            rowScanPositions.Add(new RowScanPosition
            {
                XStartPos = xStartPos,
                XEndPos = xEndPos,
                XSpeed = xSpeed,
                YPos = yPos,
                YSpeed = ySpeed
            });

            leftScanLength -= step;
            rowMiddleY += step * scanDirection;
            rowIndex += 1;
        }
        
        return rowScanPositions;
    }

    public IList<RowScanPosition> GeneratePositionsForQa(Position startPos, Guid scanId, ScanType scanType, double length, 
        double width, double xSpeed, double ySpeed)
    {
        // 以startPos为Y方向的中心点， X方向的起始点
        var scanDirection = GetYScanDirection(scanType);
        // 激光灯位置与射线位置不重合，假设的是重合的，所以这里需要坐标转换，-60, +25
        var preStartPos = new Position(Y: startPos.Y -60, X: startPos.X + 25);

        var rowScanPositions = new List<RowScanPosition>();
        var leftScanLength = length;
        var xMinPos = preStartPos.X;
        var yMaxPos = preStartPos.Y;
        var rowIndex = 0;
        var isFullBodyScan = scanType switch
        {
            ScanType.FullBody => true,
            _ => false
        };
        const int step = 12;
        var xMax = isFullBodyScan ? 650 : 640; // 速度模式有刹车距离，不能直接使用最大值
        var xMin = isFullBodyScan ? 0 : 10;
        const int yMax = 1949;
        const int yMin = 1;
        while (leftScanLength > 0)
        {
            var sign = (rowIndex % 2 == 0) switch
            {
                true => 1,
                _ => -1
            };

            // can not scan more than we can
            var (xStartPos, xEndPos) = (sign > 0) switch
            {
                true => (xMinPos, xMinPos + width),
                _ => (xMinPos + width, xMinPos),
            };
            // var xStartPos = xMinPos + width / 2.0 * sign;
            if ((xStartPos < xMin) || (xStartPos > xMax))
            {
                throw new Exception($"X扫描起始范围超出限制：{xStartPos}, 请尝试将激光灯向病床中心移动或者减小扫描宽度");
            }
            // var xEndPos = xMinPos + width / 2.0 * (-sign);
            if (xEndPos < xMin || xEndPos > xMax)
            {
                throw new Exception($"X扫描结束范围超出限制：{xEndPos}, 请尝试将激光灯向病床中心移动或者减小扫描宽度");
            }
            var yPos = yMaxPos;
            if (yPos is < yMin or > yMax)
            {
                logger.LogWarning("scan plan length is more than we can do, won't create it");
                break;
            }
            rowScanPositions.Add(new RowScanPosition
            {
                XStartPos = xStartPos,
                XEndPos = xEndPos,
                XSpeed = xSpeed,
                YPos = yPos,
                YSpeed = ySpeed
            });

            leftScanLength -= step;
            yMaxPos += step * scanDirection;
            rowIndex += 1;
        }

        return rowScanPositions;
    }

    public void UpdateStartPositionByDelta(ScanType scanType, Guid scanId, double deltaX, double deltaY)
    {
        var prePos = _scanStartPositions[scanId];
        var (newX, newY) = scanType switch
        {
            ScanType.RightHand  => (deltaX, deltaY),
            ScanType.LeftForearm => (deltaX, -deltaY),
            ScanType.RightForearm => (-deltaX, deltaY),
            _ => (-deltaX, -deltaY)
        };
        _scanStartPositions[scanId] = new Position(X: prePos.X + newX, Y: prePos.Y + newY);
    }

    public void RemoveStartPosByScanId(Guid scanId)
    {
        _scanStartPositions.Remove(scanId, out _);
    }

    public void Clear()
    {
        _scanStartPositions.Clear();
    }

    private int GetYScanDirection(ScanType scanType)
    {
        return Scan.Utils.IsHeadToFootScan(scanType) switch
        {   
            true => -1,
            _ => 1,
        };
    }
}