using System.Collections;
using System.Collections.Concurrent;
using BMD.DeviceControl;
using BMDControlClient;
using DataModel.Types.Scan;

namespace BMD.Scan;

public record Position(double X, double Y);

public record PositionDelta
{
    public double DeltaX { get; init; }
    public double DeltaY { get; init; }
}
public class ScanReqCreator(FullBodyDeviceControl deviceControl)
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

        var scanDirection = GetYScanDirection(scanType);
        var pos = _scanStartPositions[scanId];
        var scanGap = GetPreScanGap(scanType);
        var preStartPos = pos with { Y = pos.Y + -scanDirection * scanGap };

        var rowScanPositions = new List<RowScanPosition>();
        var leftScanLength = length + scanGap * 2;
        var rowMiddleX = preStartPos.X;
        var rowMiddleY = preStartPos.Y;
        var rowIndex = 0;
        var step = 12;
        while (leftScanLength > 0)
        {
            var sign = (rowIndex % 2 == 0) switch
            {
                true => 1,
                _ => -1
            };

            var xStartPos = rowMiddleX + width / 2.0 * sign;
            var xEndPos = rowMiddleX + width / 2.0 * (-sign);
            var yPos = rowMiddleY;
            rowScanPositions.Add(new RowScanPosition
            {
                XStartPos = xStartPos,
                XEndPos = xEndPos,
                XSpeed = xSpeed,
                YPos = yPos,
                YSpeed = ySpeed
            });

            leftScanLength -= step;
            rowMiddleY += step;
            rowIndex += 1;
        }
        
        return rowScanPositions;
    }

    public void UpdateStartPositionByDelta(Guid scanId, double deltaX, double deltaY)
    {
        var prePos = _scanStartPositions[scanId];
        _scanStartPositions[scanId] = new Position(X: prePos.X + deltaX, Y: prePos.Y + deltaY);
    }

    public void RemoveStartPosByScanId(Guid scanId)
    {
        _scanStartPositions.Remove(scanId, out _);
    }

    private int GetYScanDirection(ScanType scanType)
    {
        return scanType switch
        {   
            ScanType.FullBody or ScanType.SmallAnimal or ScanType.LeftForearm or ScanType.LeftHand => -1,
            _ => 1,
        };
    }

    private int GetPreScanGap(ScanType scanType)
    {
        // 80mm
        return 20;
    }
}