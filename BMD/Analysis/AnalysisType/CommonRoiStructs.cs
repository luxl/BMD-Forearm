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