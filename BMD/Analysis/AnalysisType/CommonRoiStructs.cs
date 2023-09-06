namespace BMD.Analysis.AnalysisType;

public record struct Point
{
    public double X { get; init; }
    public double Y { get; init; }
}

public record struct StraightLine
{
    public Point L1 { get; init; }
    public Point L2 { get; init; }
}

public record struct Rectangle
{
    public Point R1 { get; init; }
    public Point R2 { get; init; }
    public Point R3 { get; init; }
    public Point R4 { get; init; }
}

public record struct Triangle
{
    public Point T1 { get; init; }
    public Point T2 { get; init; }
    public Point T3 { get; init; }
}

public record struct Circle
{
    public Point Center { get; init; }
    public double Radius { get; init; }
}

public record struct BoneDensityValue
{
    public double BMD { get; init; }
    public double BMC { get; init; }
    public double Area { get; init; }
    public double? Tvalue { get; init; }
    public double? Zvalue { get; init; }
}

public record struct Infor
{
    public double AvgTissueThickness { get; init; }
    public double TissuePerFat { get; init; }
}