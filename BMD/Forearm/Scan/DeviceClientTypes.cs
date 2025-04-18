namespace BMD.Forearm.Scan
{
    public static class TubeProtocolTool
    {
        public static TimeSpan ReturnIfTimeIsValid(TimeSpan checkTime, string paramName) =>
            checkTime < TimeSpan.FromMilliseconds(25600) && checkTime.Milliseconds >= TimeSpan.Zero.Milliseconds
            ? checkTime
            : throw new ArgumentException("Argumante out of tube protocol time range [0,256)", paramName);

        public static double ReturnIfEnergyParamValid(double energy, string paramName) =>
            energy >= 36 && energy <= 90
            ? energy
            : throw new ArgumentException($"energy param value {energy} out of range [36,90]", paramName);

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

    [MessagePack.MessagePackObject(true)]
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
        public required TimeSpan EnergySwitchTime 
        {
            get => energySwitchTime;
            init => energySwitchTime = TubeProtocolTool.ReturnIfTimeIsValid(value, nameof(EnergySwitchTime));
        }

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
    public record DetectorInit
    {
        public required int FrameRate { get; set; }
        public required Guid ScanId { get; set; }
        public required TubePayload TubePayload { get; set; }
        public required int[] InterestedFrameNumber { get; set; }
        public bool? IsEnableTube { get; set; }

        public static DetectorInit DefaultParam(Guid scanId, IConfiguration configuration)
        {
            var lowEnergyInterestedFrames = configuration.GetSection("InterestedFrames").GetSection("Low").Get<int[]>()!;
            var highEnergyInterestedFrames = configuration.GetSection("InterestedFrames").GetSection("High").Get<int[]>()!;
            
            return new DetectorInit
            {
                FrameRate = 20,
                ScanId = scanId,
                TubePayload = new()
                {
                    EnergyLowKV = 40,
                    EnergyHighKV = 70,
                    EnergyLowExplosureTime = TimeSpan.FromSeconds(2.6),
                    EnergySwitchTime = TimeSpan.Zero,
                    EnergyHighExplosureTime = TimeSpan.FromSeconds(3.4),
                    EnergyLowElectricCurrentMA = 0.45,
                    EnergyHighElectricCurrentMA = 0.25
                },
                InterestedFrameNumber = lowEnergyInterestedFrames.Concat(highEnergyInterestedFrames).ToArray()
            };
        }
    }

    [MessagePack.MessagePackObject(true)]
    public record ImageAffine
    {
        public required float M11 { get; set; }
        public required float M12 { get; set; }
        public required float M13 { get; set; }
        public required float M14 { get; set; }
        public required float M21 { get; set; }
        public required float M22 { get; set; }
        public required float M23 { get; set; }
        public required float M24 { get; set; }
        public required float M31 { get; set; }
        public required float M32 { get; set; }
        public required float M33 { get; set; }
        public required float M34 { get; set; }
        public required float M41 { get; set; }
        public required float M42 { get; set; }
        public required float M43 { get; set; }
        public required float M44 { get; set; }
    }
    [MessagePack.MessagePackObject(true)]
    public record ImageShape
    {
        public required int X { get; set; }
        public required int Y { get; set; }
        public required int Z { get; set; }
    }
    [MessagePack.MessagePackObject(true)]
    public record ImagePixelSize
    {
        public required double X { get; set; }
        public required double Y { get; set; }
        public required double Z { get; set; }
    }

    [MessagePack.MessagePackObject(true)]
    public record Image
    {
        public required ImageShape Shape { get; set; }
        public required ImagePixelSize PixelSize { get; set; }
        public required ImageAffine Affine { get; set; }
        public required string DataType { get; set; }
        public required byte[][] Data { get; set; }
    }

    [MessagePack.MessagePackObject(true)]
    public record DetectorReturn
    {
        public required int FrameRate { get; set; }
        public required TubePayload TubePayload { get; set; }
        public required Image Image { get; set; }
    }
}
