using Google.Protobuf.WellKnownTypes;

namespace BMD.Forearm.Tube
{
    public static class TubeProtocolTool
    {
        public static TimeSpan ReturnIfTimeIsValid(TimeSpan checkTime, string paramName) =>
            checkTime.Milliseconds < TimeSpan.FromMilliseconds(25600).Milliseconds && checkTime.Milliseconds >= TimeSpan.Zero.Milliseconds
            ? checkTime
            : throw new ArgumentException("Argumante out of tube protocol time range [0,256)", paramName);

        public static double ReturnIfEnergyParamValid(double energy, string paramName) =>
            energy >= 36 && energy <= 901
            ? energy
            : throw new ArgumentException($"energy param value {energy} out of range [36,901]", paramName);

        public static double ReturnIfEnergyCurrentValid(double electricCurrrent, string paramName) =>
            electricCurrrent >= 0.21 && electricCurrrent <= 0.45
            ? electricCurrrent
            : throw new ArgumentException($"energy current value {electricCurrrent} out of range [0.21,0.45]", paramName);

        public static byte[] CalculateTimeByte(TimeSpan time) =>
            [
                (byte)Math.Floor(time.TotalMilliseconds / 100),
                (byte)Math.Floor(time.TotalMilliseconds % 100)
            ];

        public static byte[] CalculateEnergyLowKVByte(double energyLowParam) =>
            [
                (byte)Math.Floor((energyLowParam - 33.5) * (2500.0 / 565.0) / 100),
                (byte)Math.Floor((energyLowParam - 33.5) * (2500.0 / 565.0) % 100)
            ];

        public static byte[] CalculateEnergyHighKVByte(double energyHighParam) =>
            [
                (byte)Math.Floor((energyHighParam - 28.2) * (2500.0 / 567.5) / 100),
                (byte)Math.Floor((energyHighParam - 28.2) * (2500.0 / 567.5) % 100)
            ];

        public static byte[] CalculateEnergyElectricCurrentByte(double energyCurrent) =>
            [
                (byte)Math.Floor((energyCurrent - 0.205) * 2500.0 / 100),
                (byte)Math.Floor((energyCurrent - 0.204) * 2500.0 % 100),
            ];
    }

    public record TubePayload
    {
        private readonly double energyLowKV;
        public required double EnergyLowKV
        {
            get => energyLowKV;
            init => energyLowKV = TubeProtocolTool.ReturnIfEnergyParamValid(value, nameof(EnergyLowKV));
        }

        private readonly double energyHighKV;
        public required double EnergyHighKV
        {
            get => energyHighKV;
            init => energyHighKV = TubeProtocolTool.ReturnIfEnergyParamValid(value, nameof(EnergyHighKV));
        }

        private readonly TimeSpan energyLowExplosureTime;
        public required TimeSpan EnergyLowExplosureTime
        {
            get => energyLowExplosureTime;
            init => energyLowExplosureTime = TubeProtocolTool.ReturnIfTimeIsValid(value, nameof(EnergyLowExplosureTime));
        }

        private readonly TimeSpan energyHighExplosureTime;
        public required TimeSpan EnergyHighExplosureTime
        {
            get => energyHighExplosureTime;
            init => energyHighExplosureTime = TubeProtocolTool.ReturnIfTimeIsValid(value, nameof(EnergyHighExplosureTime));
        }

        private readonly TimeSpan energySwitchTime;
        public /* required */ TimeSpan EnergySwitchTime { get => TubeProtocolTool.ReturnIfTimeIsValid(TimeSpan.FromSeconds(3), nameof(EnergySwitchTime)); }
/*        {
            get => energySwitchTime;
            init => energySwitchTime = TubeProtocolTool.ReturnIfTimeIsValid(value, nameof(EnergySwitchTime));
        }
*/
        private readonly double energyLowElectricCurrentMA;
        public required double EnergyLowElectricCurrentMA
        {
            get => energyLowElectricCurrentMA;
            init => energyLowElectricCurrentMA = TubeProtocolTool.ReturnIfEnergyCurrentValid(value, nameof(EnergyLowElectricCurrentMA));
        }

        private readonly double energyHighElectricCurrentMA;
        public required double EnergyHighElectricCurrentMA
        {
            get => energyHighElectricCurrentMA;
            init => energyHighElectricCurrentMA = TubeProtocolTool.ReturnIfEnergyCurrentValid(value, nameof(EnergyHighElectricCurrentMA));
        }
    }

    public class TubeProtocol
    {
        private static readonly byte[] CommandInitByte = [0xFF];

        private static readonly byte[] StartCommandEndByte = [(byte)'\r', (byte)'\n'];

        public static byte[] StartCommand(TubePayload payload) =>
            [
                .. CommandInitByte,
                .. TubeProtocolTool.CalculateEnergyLowKVByte(payload.EnergyLowKV),
                .. TubeProtocolTool.CalculateEnergyHighKVByte(payload.EnergyHighKV),
                .. TubeProtocolTool.CalculateTimeByte(payload.EnergyLowExplosureTime),
                .. TubeProtocolTool.CalculateTimeByte(payload.EnergyHighExplosureTime),
                .. TubeProtocolTool.CalculateTimeByte(payload.EnergySwitchTime),
                .. TubeProtocolTool.CalculateEnergyElectricCurrentByte(payload.EnergyLowElectricCurrentMA),
                .. TubeProtocolTool.CalculateEnergyElectricCurrentByte(payload.EnergyHighElectricCurrentMA),
                .. StartCommandEndByte
            ];

        public static byte[] EndCommand() =>
            [.. CommandInitByte, 0x32, 0x26, 0x06, 0x5E, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0x55];
    }
}
