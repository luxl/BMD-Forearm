using DataModel.Types.Scan;
namespace BMD.Tests
{
    public class UtilUnitTest
    {
        [Fact]
        public void TestIsHeadToFootScan()
        {
            Assert.True(Scan.Utils.IsHeadToFootScan(ScanType.FullBody));
            Assert.True(Scan.Utils.IsHeadToFootScan(ScanType.SmallAnimal));
            Assert.True(Scan.Utils.IsHeadToFootScan(ScanType.LeftForearm));
            Assert.True(Scan.Utils.IsHeadToFootScan(ScanType.RightHand));

            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.OrthostaticSpine));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.LeftFemur));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.RightFemur));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.AtypicalFemurFracture));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.RightForearm));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.LateralSpine));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.Kid));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.LeftHand));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.LeftOrthopedicHip));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.RightOrthopedicHip));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.LeftOrthopedicKnee));
            Assert.False(Scan.Utils.IsHeadToFootScan(ScanType.RightOrthopedicKnee));
        }
    }
}
