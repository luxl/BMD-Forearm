using BMD.Controllers.Scan;
using DataModel;
using DataModel.Types.Scan;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Tests
{
    public class ScanUnitTest
    {
        private Guid ScanId;

        internal static async void AssertFindScanEqual(ScanSchema.Scan scan)
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var scanService = new ForearmScanController(db);
            var getScan = await scanService.GetScan(scan.Id, cancelSource.Token);

            var httpscan = getScan.AssertOkResultAndGetReturn<HttpScan>();

            Assert.True(httpscan.Id == scan.Id);
            Assert.True(httpscan.Name == scan.Name);
            Assert.True(httpscan.ScanWidthMm == scan.ScanWidthMm);
            Assert.True(httpscan.ScanLengthMm == scan.ScanLengthMm);
            Assert.True(httpscan.ArmStartPosition == scan.ArmStartPosition);
            Assert.True(httpscan.ScanType == scan.ScanType);
            Assert.True(httpscan.TableStartPosition == scan.TableStartPosition);
            Assert.True(httpscan.Description == scan.Description);
        }

        [Fact]
        public async void TestAddScan()
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var scanService = new ForearmScanController(db);
            ScanId = Guid.NewGuid();
            var scan = new ScanSchema.Scan
            {
                Id = ScanId,
                Name = "test",
                ScanType = ScanType.FullBody.ToString(),
                ScanLengthMm = 1,
                ScanWidthMm = 2,
            };
            var addScanResult = await scanService.AddScan(scan, cancelSource.Token);
            Assert.IsType<OkObjectResult>(addScanResult);
            AssertFindScanEqual(scan);
        }

        [Fact]
        public async void TestAddInvalidScan()
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var scanService = new ForearmScanController(db);
            var scan = new ScanSchema.Scan
            {
                Id = Guid.NewGuid(),
                Name = "test",
                ScanType = "invalid Type",
                ScanLengthMm = 1,
                ScanWidthMm = 2,
            };

            var addScanResult = await scanService.AddScan(scan, cancelSource.Token);
            Assert.IsNotType<OkObjectResult>(addScanResult);
        }

        [Fact]
        public async void TestUpdateScan()
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var scanService = new ForearmScanController(db);
            var scan = new ScanSchema.Scan
            {
                Id = ScanId,
                Name = "update test",
                ScanType = ScanType.FullBody.ToString(),
                ScanLengthMm = 10,
                ScanWidthMm = 22,
            };
            var updateScanResult = await scanService.UpdateScan(scan, cancelSource.Token);
            Assert.IsType<OkObjectResult>(updateScanResult);
            AssertFindScanEqual(scan);
        }

        [Fact]
        public async void TestUpdateInvalidScan()
        {
            using var db = BMDConnection.DB();
            using var cancelSource = new CancellationTokenSource();
            var scanService = new ForearmScanController(db);
            var scan = new ScanSchema.Scan
            {
                Id = ScanId,
                Name = "update test",
                ScanType = "invalid scan",
                ScanLengthMm = 10,
                ScanWidthMm = 22,
            };
            var updateScanResult = await scanService.UpdateScan(scan, cancelSource.Token);
            Assert.IsNotType<OkObjectResult>(updateScanResult);
        }


    }
}