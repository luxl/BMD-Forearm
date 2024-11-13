namespace BMD.Forearm.Camera;

public record CameraSetting
{
    /// <summary>
    /// 亮度
    /// </summary>
    public required SingleItemSetting Brightness { get; set; }
    /// <summary>
    /// 对比度
    /// </summary>
    public required SingleItemSetting Contrast { get; set; }
    /// <summary>
    /// 色调
    /// </summary>
    public required SingleItemSetting Hue { get; set; }
    /// <summary>
    /// 饱和度
    /// </summary>
    public required SingleItemSetting Saturation { get; set; }
    /// <summary>
    /// 清晰度
    /// </summary>
    public required SingleItemSetting Sharpness { get; set; }
    /// <summary>
    /// 伽马
    /// </summary>
    public required SingleItemSetting Gamma { get; set; }
    /// <summary>
    /// 白平衡
    /// </summary>
    public required SingleItemSetting WhiteBalance { get; set; }
    /// <summary>
    /// 逆光对比
    /// </summary>
    public required SingleItemSetting BacklightCompensation { get; set; }
    /// <summary>
    /// 增益
    /// </summary>
    public required SingleItemSetting Gain { get; set; }
    
    public required SingleItemSetting Exposure { get; set; }
    public required SingleItemSetting Zoom { get; set; }
    public required SingleItemSetting Iris { get; set; }
    
    public required SingleItemSetting Focus { get; set; }
}

public record SingleItemSetting
{
    public required bool IsEnabled { get; init; }
    public required int Value { get; init; }
    public required int Flag { get; init; }
    public required CameraPropertyRange? Range { get; init; }
}

public record CameraPropertyRange
{
    public required int Min { get; init; }
    public required int Max { get; init; }
    public required int Step { get; init; }
    public required int Default { get; init; }
    public required int Flag { get; init; }
}