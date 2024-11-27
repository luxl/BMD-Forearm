using System.IO.Ports;
using FluentModbus;

namespace BMD.Forearm.Battery;

public class BatteryMessenger(string port): IDisposable
{
    private readonly ModbusRtuClient _rtuClient = new ModbusRtuClient
    {
        Parity = Parity.None,
        BaudRate = 9600,
        StopBits = StopBits.One,
        ReadTimeout = 1000,
        WriteTimeout = 1000
    };
    private const int UnitIdentifier = 0x81;
    
    public void Connect()
    {
        _rtuClient.Connect(port, ModbusEndianness.BigEndian);
        Console.WriteLine("modbus connected");
    }

    /// <summary>
    /// 获取电池总电压
    /// </summary>
    public async Task<double> GetTotalVoltage()
    {
        var r = await _rtuClient.ReadHoldingRegistersAsync<ushort>(UnitIdentifier, 0x38, 1);
        return r.Span[0] / 10.0;
    }

    public async Task<double> GetTotalCurrent()
    {
        var r = await _rtuClient.ReadHoldingRegistersAsync<ushort>(UnitIdentifier, 0x39, 1);
        return (r.Span[0] - 30000) / 10.0;
    }

    public async Task<(int, double?[])> GetAllBatteryTemps()
    {
        var r = await _rtuClient.ReadHoldingRegistersAsync<ushort>(UnitIdentifier, 0x30, 8);
        var r2 = await _rtuClient.ReadHoldingRegistersAsync<ushort>(UnitIdentifier, 0x3C, 1);
        return (r2.Span[0], r.Span.ToArray().Select(ConvertTemp).ToArray());
    }

    public async Task<double> GetSoc()
    {
        var r = await _rtuClient.ReadHoldingRegistersAsync<ushort>(UnitIdentifier, 0x3A, 1);
        return r.Span[0] / 1000.0;
    }

    public async Task<BatteryBasicInfo> GetBasicInfo()
    {
        Console.WriteLine("read 1");
        var b1 = await _rtuClient.ReadHoldingRegistersAsync<ushort>(UnitIdentifier, 0x48, 5);
        var chargingState = b1.Span[0] switch
        {
            0 => "Idle",
            1 => "Charging",
            2 => "DisCharging",
            _ => throw new Exception("Unknown charging state")
        };
        var hasCharger = b1.Span[1] == 1;
        var hasLoad = b1.Span[2] == 1;
        var remainCapacity = b1.Span[3] * 0.1;
        var cycleCount = b1.Span[4];
        await Task.Delay(TimeSpan.FromMilliseconds(50));
        
        Console.WriteLine("read 2");
        var b2 = await _rtuClient.ReadHoldingRegistersAsync<ushort>(UnitIdentifier, 0x57, 3);
        var averageVoltage = b2.Span[0];
        var watts = b2.Span[1];
        var energy = b2.Span[2];
        await Task.Delay(TimeSpan.FromMilliseconds(50));

        Console.WriteLine("read 3");
        var b3 = await _rtuClient.ReadHoldingRegistersAsync<ushort>(UnitIdentifier, 0x5A, 3);
        Console.WriteLine($"b3: {b3.Span[0]}, {b3.Span[1]}, {b3.Span[2]}");
        var mosTemp = ConvertTemp(b3.Span[0]);
        var environmentTemp = ConvertTemp(b3.Span[1]);
        var heatingTemp = ConvertTemp(b3.Span[2]);
        await Task.Delay(TimeSpan.FromMilliseconds(50));

        Console.WriteLine("read 4");
        var b4 = await _rtuClient.ReadHoldingRegistersAsync<ushort>(UnitIdentifier, 0x64, 1);
        var remainingChargeTime = b4.Span[0];
        await Task.Delay(TimeSpan.FromMilliseconds(50));

        Console.WriteLine("read 5");
        var (batteryCount, allTemps) = await GetAllBatteryTemps();
        
        Console.WriteLine("read 6");
        var soc = await GetSoc();
        
        Console.WriteLine("read 7");
        var totalVoltage = await GetTotalVoltage();
        
        Console.WriteLine("read 8");
        var current = await GetTotalCurrent();
        
        return new BatteryBasicInfo
        {
            StateOfCharge = soc,
            Temperature = allTemps,
            TotalVoltage = totalVoltage,
            Current = current,
            RemainingCapacity = remainCapacity,
            ChargingState = chargingState,
            HasCharger = hasCharger,
            HasLoad = hasLoad,
            AverageVoltage = averageVoltage,
            Watts = watts,
            EnvironmentTemperature = environmentTemp,
            RemainingChargeTime = remainingChargeTime,
            CycleCount = cycleCount,
            BatteryCount = batteryCount,
            MosTemperature = mosTemp,
            HeatingTemperature = heatingTemp
        };
    }

    public async Task<BatteryErrorInfo> GetErrorInfo()
    {
        var r = await _rtuClient.ReadHoldingRegistersAsync<byte>(UnitIdentifier, 0x6D, 14);
        var overVoltageLevel = GetBit0To2(r.Span[1]);
        var underVoltageLevel = GetBit3To5(r.Span[1]);
        var isAiChargedConnected = GetBit6Equal1(r.Span[1]);
        var isAiChargedConnFailed = GetBit7Equal1(r.Span[1]);
        var voltageGapLevel = GetBit0To2(r.Span[0]);
        var chargeTempTooHighLevel = GetBit3To5(r.Span[0]);
        var isAiDischargeEquipmentConnected = GetBit6Equal1(r.Span[0]);
        var isAiDischargeEquipmentConnFailed = GetBit7Equal1(r.Span[0]);

        var chargeTempTooLowLevel = GetBit0To2(r.Span[3]);
        var disChargeTempTooHighLevel = GetBit3To5(r.Span[3]);
        var isChargeMosTempTooHigh = GetBit6Equal1(r.Span[3]);
        var isChargeMosTempFailed = GetBit7Equal1(r.Span[3]);
        var disChargeTempTooLowLevel = GetBit0To2(r.Span[2]);
        var tempGapTooHighLevel = GetBit3To5(r.Span[2]);
        var isDisChargeMosTempTooHigh = GetBit6Equal1(r.Span[2]);
        var isDisChargeMosTempFailed = GetBit7Equal1(r.Span[2]);

        var totalVoltageTooHighLevel = GetBit0To2(r.Span[5]);
        var totalVoltageTooLowLevel = GetBit3To5(r.Span[5]);
        var isShortCircuitProtection = GetBit6Equal1(r.Span[5]);
        var chargeOverCurrentLevel = GetBit0To2(r.Span[4]);
        var disChargeOverCurrentLevel = GetBit3To5(r.Span[4]);
        var isLowVoltageForbidCharging = GetBit6Equal1(r.Span[4]);
        var isHighVoltageForbidDisCharging = GetBit7Equal1(r.Span[4]);

        var socTooLowLevel = GetBit0To2(r.Span[7]);
        var sohTooLowLevel = GetBit3To5(r.Span[7]);
        var isParallelCommunicationSuccess = GetBit6Equal1(r.Span[7]);
        var isParallelCommunicationFailed = GetBit7Equal1(r.Span[7]);
        var mosTempTooHighLevel = GetBit0To2(r.Span[6]);
        var tempOutOfControlLevel = GetBit3To5(r.Span[6]);
        
        // skip 8,9

        var isAfeChipFailed = GetBitEqual1(r.Span[10], 0);
        var isAfeCommunicationFailed = GetBitEqual1(r.Span[10], 1);
        var isAfeSamplingFailed = GetBitEqual1(r.Span[10], 2);
        var isVoltageDetectingFailed = GetBitEqual1(r.Span[10], 3);
        var isVoltageSamplingLineOffline = GetBitEqual1(r.Span[10], 4);
        var isTotalVoltageDetectionFailed = GetBitEqual1(r.Span[10], 5);
        var isCurrentDetectionFailed = GetBitEqual1(r.Span[10], 6);
        var isTempDetectionFailed = GetBitEqual1(r.Span[10], 7);

        var isTempSamplingLineOffline = GetBitEqual1(r.Span[13], 0);
        var isEepromFailed = GetBitEqual1(r.Span[13], 1);
        var isFlashFailed = GetBitEqual1(r.Span[13], 2);
        var isRtcFailed = GetBitEqual1(r.Span[13], 3);
        var isChargeMosFailed = GetBitEqual1(r.Span[13], 4);
        var isDisChargeMosFailed = GetBitEqual1(r.Span[13], 5);
        var isPreChargeMosFailed = GetBitEqual1(r.Span[13], 6);
        var isPreChargeFailed = GetBitEqual1(r.Span[13], 7);

        var isFanWorking = GetBitEqual1(r.Span[12], 4);
        var isHeatingWorking = GetBitEqual1(r.Span[12], 5);
        var isCurrentLimitModuleWorking = GetBitEqual1(r.Span[12], 6);
        var isHeatingFailed = GetBitEqual1(r.Span[12], 7);

        return new BatteryErrorInfo
        {
            OverVoltageLevel = overVoltageLevel,
            UnderVoltageLevel = underVoltageLevel,
            IsAiChargerConnected = isAiChargedConnected,
            IsAiChargerConnFailed = isAiChargedConnFailed,
            VoltageGapLevel = voltageGapLevel,
            ChargeTempTooHighLevel = chargeTempTooHighLevel,
            IsAiDischargeEquipmentConnected = isAiDischargeEquipmentConnected,
            IsAiDischargeEquipmentConnFailed = isAiDischargeEquipmentConnFailed,
            ChargeTempTooLowLevel = chargeTempTooLowLevel,
            DisChargeTempTooHighLevel = disChargeTempTooHighLevel,
            DisChargeTempTooLowLevel = disChargeTempTooLowLevel,
            TempGapTooHighLevel = tempGapTooHighLevel,
            IsChargeMosTempTooHigh = isChargeMosTempTooHigh,
            IsChargeMosTempFailed = isChargeMosTempFailed,
            IsDisChargeMosTempTooHigh = isDisChargeMosTempTooHigh,
            IsDisChargeMosTempFailed = isDisChargeMosTempFailed,
            TotalVoltageTooHighLevel = totalVoltageTooHighLevel,
            TotalVoltageTooLowLevel = totalVoltageTooLowLevel,
            IsShortCircuitProtection = isShortCircuitProtection,
            ChargeOverCurrentLevel = chargeOverCurrentLevel,
            DisChargeOverCurrentLevel = disChargeOverCurrentLevel,
            IsLowVoltageForbidCharging = isLowVoltageForbidCharging,
            IsHighVoltageForbidDischarging = isHighVoltageForbidDisCharging,
            SocTooLowLevel = socTooLowLevel,
            SohTooLowLevel = sohTooLowLevel,
            IsParallelCommunicationFailed = isParallelCommunicationFailed,
            MosTempTooHighLevel = mosTempTooHighLevel,
            TempOutOfControlLevel = tempOutOfControlLevel,
            IsAfeChipFailed = isAfeChipFailed,
            IsAfeCommunicationFailed = isAfeCommunicationFailed,
            IsAfeSamplingFailed = isAfeSamplingFailed,
            IsVoltageDetectionFailed = isVoltageDetectingFailed,
            IsVoltageSamplingLineOffline = isVoltageSamplingLineOffline,
            IsTotalVoltageDetectionFailed = isTotalVoltageDetectionFailed,
            IsCurrentDetectionFailed = isCurrentDetectionFailed,
            IsTempDetectionFailed = isTempDetectionFailed,
            IsTempSamplingLineOffline = isTempSamplingLineOffline,
            IsEepromFailed = isEepromFailed,
            IsFlashFailed = isFlashFailed,
            IsRtcFailed = isRtcFailed,
            IsChargeMosFailed = isChargeMosFailed,
            IsDisChargeMosFailed = isDisChargeMosFailed,
            IsPreChargeMosFailed = isPreChargeMosFailed,
            IsPreChargeFailed = isPreChargeFailed,
            IsFanWorking = isFanWorking,
            IsHeatingWorking = isHeatingWorking,
            IsCurrentLimitModuleWorking = isCurrentLimitModuleWorking,
            IsHeatingFailed = isHeatingFailed
        };

    }

    private bool GetBitEqual1(byte value, int bit)
    {
        return (value & (1 << bit)) != 0;
    }
    
    
    private int GetBit0To2(byte value)
    {
        return value & 0x07;
    }

    private int GetBit3To5(byte value)
    {
        return (value & 0x38) >> 3;
    }

    private bool GetBit6Equal1(byte value)
    {
        return (value & 0x40) == 0x40;
    }
    
    private bool GetBit7Equal1(byte value)
    {
        return (value & 0x80) == 0x80;
    }
    private double? ConvertTemp(ushort temp)
    {
        if (temp > 140)
        {
            return null;
        }
        return (temp - 40);
    }

    public void Dispose()
    {
        _rtuClient.Dispose();
    }
}