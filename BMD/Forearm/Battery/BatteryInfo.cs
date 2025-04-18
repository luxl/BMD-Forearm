namespace BMD.Forearm.Battery;

public record BatteryInfo
{
    public required BatteryBasicInfo BasicInfo { get; init; }
    public required BatteryErrorInfo ErrorInfo { get; init; }
}