using BMD.Activation;
using Microsoft.Extensions.DependencyInjection;

namespace BMD.Tests
{
    public class ActivationUnitTest
    {
        [Fact]
        public void TestFingerPrint()
        {
            var print = FingerPrint.CalculateFingerPrint("");
            Assert.NotEmpty(print);

            Assert.Equal(print, FingerPrint.CalculateFingerPrint(""));

            Assert.NotEqual(print, FingerPrint.CalculateFingerPrint(Guid.NewGuid().ToString()));
        }
    }
}
