/*using BMD.Forearm.Tube;

namespace BMD.Tests
{
    public class TubeProtocolTest
    {
        [Fact]
        public void TestTimeChecker()
        {
            var lowbound = TimeSpan.Zero;

            Assert.Equal(TubeProtocolTool.ReturnIfTimeIsValid(lowbound, ""), lowbound);

            var upper = TimeSpan.FromMilliseconds(25600);

            Assert.Throws<ArgumentException>(() => TubeProtocolTool.ReturnIfTimeIsValid(upper, ""));

            var upperValid = TimeSpan.FromMilliseconds(25599.999999);
            Assert.Equal(TubeProtocolTool.ReturnIfTimeIsValid(upperValid, ""), upperValid);
        }

        [Fact]
        public void TestTimeCalcByte()
        {
            var ex = TimeSpan.FromMilliseconds(3000);

            Assert.Equal(TubeProtocolTool.CalculateTimeByte(ex), [0x1E, 0x00]);
        }

        [Fact]
        public void TestEnergyLowKvCalcByte()
        {
            var ex = 40;
            Assert.Equal(TubeProtocolTool.CalculateEnergyLowKVByte(ex), [0x00, 0x1C]);
        }

        [Fact]
        public void TestEnergyHighKvCalcByte()
        {
            var ex = 80;
            Assert.Equal(TubeProtocolTool.CalculateEnergyHighKVByte(ex), [0x02, 0x1C]);
        }

        [Fact]
        public void TestEnergyCurrentCalcByte()
        {
            var ex = 0.45;
            Assert.Equal(TubeProtocolTool.CalculateEnergyElectricCurrentByte(ex), [0x06, 0x0F]);
        }

        [Fact]
        public void TestPayloadCalcByte()
        {
            var ex = new TubePayload
            {
                EnergyLowKV = 40,
                EnergyHighKV = 80,
                //EnergySwitchTime = TimeSpan.FromMilliseconds(3000),
                EnergyLowExplosureTime = TimeSpan.FromMilliseconds(3000),
                EnergyHighExplosureTime = TimeSpan.FromMilliseconds(3000),
                EnergyLowElectricCurrentMA = 0.45,
                EnergyHighElectricCurrentMA = 0.45
            };

            byte[] supposedResult =
                [
                    0xFF,
                    0x00,
                    0x1C,
                    0x02,
                    0x1C,
                    0x1E,
                    0x00,
                    0x1E,
                    0x00,
                    0x1E,
                    0x00,
                    0x06,
                    0x0F,
                    0x06,
                    0x0F,
                    0x0D,
                    0x0A
                ];

            Assert.Equal(TubeProtocol.StartCommand(ex), supposedResult);

            byte[] supposedEnd = [0xFF, 0x32, 0x26, 0x06, 0x5E, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFF, 0x55];
            Assert.Equal(TubeProtocol.EndCommand(), supposedEnd);
        }
    }
}
*/