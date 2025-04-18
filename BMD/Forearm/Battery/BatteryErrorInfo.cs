namespace BMD.Forearm.Battery;

public record BatteryErrorInfo
{
    /// <summary>
    /// 单体过压告警等级
    /// </summary>
    public required int OverVoltageLevel { get; init; }
    /// <summary>
    /// 单体欠压告警等级
    /// </summary>
    public required int UnderVoltageLevel { get; init; }
    /// <summary>
    /// 智能充电器连接状态
    /// </summary>
    public required bool IsAiChargerConnected { get; init; }
    /// <summary>
    /// 智能充电器连接失败
    /// </summary>
    public required bool IsAiChargerConnFailed { get; init; }
    /// <summary>
    /// 压差过大警告等级
    /// </summary>
    public required int VoltageGapLevel { get; init; }
    /// <summary>
    /// 充电高温警告等级
    /// </summary>
    public required int ChargeTempTooHighLevel { get; init; }
    /// <summary>
    /// 智能放电设备连接状态
    /// </summary>
    public required bool IsAiDischargeEquipmentConnected { get; init; }
    /// <summary>
    /// 智能放电设备连接失败
    /// </summary>
    public required bool IsAiDischargeEquipmentConnFailed { get; init; }
    /// <summary>
    /// 充电低温警告等级
    /// </summary>
    public required int ChargeTempTooLowLevel { get; init; }
    /// <summary>
    /// 放电高温警告等级
    /// </summary>
    public required int DisChargeTempTooHighLevel { get; init; }
    /// <summary>
    /// 放电低温警告等级
    /// </summary>
    public required int DisChargeTempTooLowLevel { get; init; }
    /// <summary>
    /// 温差过大警告等级
    /// </summary>
    public required int TempGapTooHighLevel { get; init; }
    /// <summary>
    /// 充电MOS温度过高
    /// </summary>
    public required bool IsChargeMosTempTooHigh { get; init; }
    /// <summary>
    /// 充电MOS温度检测故障
    /// </summary>
    public required bool IsChargeMosTempFailed { get; init; }
    /// <summary>
    /// 放电MOS温度过高
    /// </summary>
    public required bool IsDisChargeMosTempTooHigh { get; init; }
    /// <summary>
    /// 放电MOS温度检测故障
    /// </summary>
    public required bool IsDisChargeMosTempFailed { get; init; }
    /// <summary>
    /// 总电压过高警告等级
    /// </summary>
    public required int TotalVoltageTooHighLevel { get; init; }
    /// <summary>
    /// 总电压过低警告等级
    /// </summary>
    public required int TotalVoltageTooLowLevel { get; init; }
    /// <summary>
    /// 短路保护
    /// </summary>
    public required bool IsShortCircuitProtection { get; init; }
    /// <summary>
    /// 充电过流告警等级
    /// </summary>
    public required int ChargeOverCurrentLevel { get; init; }
    /// <summary>
    /// 放电过流告警等级
    /// </summary>
    public required int DisChargeOverCurrentLevel { get; init; }
    /// <summary>
    /// 低压禁止充电
    /// </summary>
    public required bool IsLowVoltageForbidCharging { get; init; }
    /// <summary>
    /// 高压禁止放电
    /// </summary>
    public required bool IsHighVoltageForbidDischarging { get; init; }
    /// <summary>
    /// SOC过低警告等级
    /// </summary>
    public required int SocTooLowLevel { get; init; }
    /// <summary>
    /// SOH过低警告等级
    /// </summary>
    public required int SohTooLowLevel { get; init; }
    /// <summary>
    /// 并联通信失败
    /// </summary>
    public required bool IsParallelCommunicationFailed { get; init; }
    /// <summary>
    /// MOS温度过高警告等级
    /// </summary>
    public required int MosTempTooHighLevel { get; init; }
    /// <summary>
    /// 热失控告警等级
    /// </summary>
    public required int TempOutOfControlLevel { get; init; }
    /// <summary>
    /// AFE芯片故障
    /// </summary>
    public required bool IsAfeChipFailed { get; init; }
    /// <summary>
    /// AFE通信故障
    /// </summary>
    public required bool IsAfeCommunicationFailed { get; init; }
    /// <summary>
    /// AFE采样故障
    /// </summary>
    public required bool IsAfeSamplingFailed { get; init; }
    /// <summary>
    /// 电压检测故障
    /// </summary>
    public required bool IsVoltageDetectionFailed { get; init; }
    /// <summary>
    /// 电压采集线离线
    /// </summary>
    public required bool IsVoltageSamplingLineOffline { get; init; }
    /// <summary>
    /// 总电压检测故障
    /// </summary>
    public required bool IsTotalVoltageDetectionFailed { get; init; }
    /// <summary>
    /// 电流检测故障
    /// </summary>
    public required bool IsCurrentDetectionFailed { get; init; }
    /// <summary>
    /// 温度检测故障
    /// </summary>
    /// <returns></returns>
    public required bool IsTempDetectionFailed { get; init; }
    /// <summary>
    /// 温度采集线离线
    /// </summary>
    public required bool IsTempSamplingLineOffline { get; init; }
    /// <summary>
    /// EEPROM故障
    /// </summary>
    public required bool IsEepromFailed { get; init; }
    /// <summary>
    /// Flash故障
    /// </summary>
    public required bool IsFlashFailed { get; init; }
    /// <summary>
    /// RTC故障
    /// </summary>
    public required bool IsRtcFailed { get; init; }
    /// <summary>
    /// 充电MOS故障
    /// </summary>
    public required bool IsChargeMosFailed { get; init; }
    /// <summary>
    /// 放电MOS故障
    /// </summary>
    public required bool IsDisChargeMosFailed { get; init; }
    /// <summary>
    /// 预充MOS故障
    /// </summary>
    public required bool IsPreChargeMosFailed { get; init; }
    /// <summary>
    /// 预充失败
    /// </summary>
    public required bool IsPreChargeFailed { get; init; }
    /// <summary>
    /// 风扇工作
    /// </summary>
    public required bool IsFanWorking { get; init; }
    /// <summary>
    /// 加热工作
    /// </summary>
    public required bool IsHeatingWorking { get; init; }
    /// <summary>
    /// 限流模块工作
    /// </summary>
    public required bool IsCurrentLimitModuleWorking { get; init; }
    /// <summary>
    /// 加热故障
    /// </summary>
    public required bool IsHeatingFailed { get; init; }
}