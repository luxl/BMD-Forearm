namespace BMD.Forearm.Battery;

public record BatteryBasicInfo
{
    /// <summary>
    /// SOC, 电量百分比
    /// </summary>
    public required double StateOfCharge { get; init; }
    /// <summary>
    /// 电池循环次数
    /// </summary>
    public required int CycleCount { get; init; }
    /// <summary>
    /// 内部电池数量
    /// </summary>
    public required int BatteryCount { get; init; }
    /// <summary>
    /// 电池温度
    /// </summary>
    public required double?[] Temperature { get; init; }
    /// <summary>
    /// 电池总电压，单位：V
    /// </summary>
    public required double TotalVoltage { get; init; }
    /// <summary>
    /// 电流，充电时电流为负值，放电时电流为正值
    /// </summary>
    public required double Current { get; init; }
    /// <summary>
    /// 电池剩余容量, AH
    /// </summary>
    public required double RemainingCapacity { get; init; }
    /// <summary>
    /// 充放电状态，Idle, Charging, Discharging
    /// </summary>
    public required string ChargingState { get; init; }
    /// <summary>
    /// 是否有充电器连接
    /// </summary>
    public required bool HasCharger { get; init; }
    /// <summary>
    /// 是否有负载
    /// </summary>
    public required bool HasLoad { get; init; }
    /// <summary>
    /// 电池平均电压, 单位：mV
    /// </summary>
    public required double AverageVoltage { get; init; }
    /// <summary>
    /// 电池功率, 单位：W
    /// </summary>
    public required double Watts { get; init; }
    /// <summary>
    /// 环境温度，单位：℃
    /// </summary>
    public required double? EnvironmentTemperature { get; init; }
    /// <summary>
    /// MOS温度
    /// </summary>
    public required double? MosTemperature { get; init; }
    /// <summary>
    /// 加热温度
    /// </summary>
    public required double? HeatingTemperature { get; init; }
    /// <summary>
    /// 剩余充电时间，单位：分钟
    /// </summary>
    public required double RemainingChargeTime { get; init; }
}