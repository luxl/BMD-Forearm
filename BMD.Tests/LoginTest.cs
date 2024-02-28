using BMD.Analysis.Controllers;
using BMD.Controllers.Analyze;
using BMD.Controllers.Patient;
using BMD.Controllers.Scan;
using BMD.Controllers.Study;
using BMD.Controllers.User.Controllers;
using BMD.Forearm.Camera;
using BMD.Forearm.Scan;
using BMD.Recon;
using BMD.Scan.Controller;
using Database.Tools;
using DataModel;
using DataModel.Types.Blob;
using DataModel.Types.Scan;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using Storage;
using System.Reactive.Linq;
using System.Text;
using static BMD.Controllers.User.Controllers.UserController;

namespace BMD.Tests
{
    public static class ServiceGetter
    {
        public static T GetController<T>() => (T)new object();
        public static T GetService<T>() => (T)new object();

        public static PatientSchema.Patient ToPatient(this UpdatePatientEntity updatePatient) => (PatientSchema.Patient)new object();
    }

    public class PrintService
    {
        public async Task PrintReport(Guid id) { }
    }

    public class Test
    {
        //private int Rnd() => (new Random()).Next(167, 1500);

        private RegisterUser registerUser = new()
        {
            UserName = "Test",
            // invalid password
            Password = "password"
        };

        [Fact]
        public async void TestInvalidRegister()
        {
            var loginService = ServiceGetter.GetController<UserController>();
            registerUser = new RegisterUser
            {
                UserName = "Test",
                // invalid password
                Password = "password"
            };
            Assert.IsNotType<OkObjectResult>(await loginService.Register(registerUser));
        }

        [Fact]
        public async void TestRegister()
        {
            var loginService = ServiceGetter.GetController<UserController>();

            var registerUser = new RegisterUser
            {
                UserName = "Test",
                // valid password
                Password = "AV@l1dP@ssword"
            };

            Assert.IsType<OkObjectResult>(await loginService.Register(registerUser));
        }

        [Fact]
        public async void TestInvalidLogin()
        {
            var loginService = ServiceGetter.GetController<UserController>();

            var loginUser = new LoginUser
            {
                UserName = registerUser.UserName,
                Password = "Inv@lidPassw0rd!",
                RememberMe = false
            };

            Assert.IsNotType<OkObjectResult>(await loginService.Login(loginUser with { Password = "Inv@lidPassw0rd!" }));
        }

        [Fact]
        public async void TestLogin()
        {
            var loginService = ServiceGetter.GetController<UserController>();

            var loginUser = new LoginUser
            {
                UserName = registerUser.UserName,
                Password = registerUser.Password,
                RememberMe = false
            };
            Assert.IsType<OkObjectResult>(await loginService.Login(loginUser));
            Assert.IsType<OkObjectResult>(loginService.Check());
        }

        [Fact]
        public async void TestLogout()
        {

            var loginService = ServiceGetter.GetController<UserController>();

            Assert.IsType<OkObjectResult>(await loginService.Logout());
            Assert.IsType<UnauthorizedObjectResult>(loginService.Check());
        }

        [Fact]
        public async void TestAutoLogout()
        {
            var loginService = ServiceGetter.GetController<UserController>();

            var loginUser = new LoginUser
            {
                UserName = registerUser.UserName,
                Password = registerUser.Password,
                RememberMe = false
            };
            Assert.IsType<OkObjectResult>(await loginService.Login(loginUser));
            Assert.IsType<OkObjectResult>(loginService.Check());
            Thread.Sleep(TimeSpan.FromHours(1));
            Assert.IsType<UnauthorizedObjectResult>(loginService.Check());
        }

        private readonly Guid PatientId = Guid.NewGuid();
        private readonly Guid OperatorId = Guid.NewGuid();


        private RegisterPatientEntity registerPatient = new RegisterPatientEntity
        {
            Id = Guid.NewGuid(),
            Name = "TestPaient",
            CurrentSex = "Female",
            CurrentHeight = 180,
            CurrentWeight = 88,
            Birthday = DateTimeOffset.Now,
            Race = "Yellow",
            ContactPhoneNumber = "Unknown"
        };

        [Fact]
        public async void TestInsertPatient()
        {
            var patientService = ServiceGetter.GetController<PatientController>();
            var cancel = (new CancellationTokenSource()).Token;
            registerPatient = new RegisterPatientEntity
            {
                Id = Guid.NewGuid(),
                Name = "TestPaient",
                CurrentSex = "Female",
                CurrentHeight = 180,
                CurrentWeight = 88,
                Birthday = DateTimeOffset.Now,
                Race = "Yellow",
                ContactPhoneNumber = "Unknown"
            };
            Assert.IsType<OkObjectResult>(await patientService.AddPatient(registerPatient, cancel));
            var getPatient = await patientService.GetPatient(registerPatient.Id, cancel);
            Assert.Equivalent(registerPatient, getPatient.AssertOkResultAndGetReturn<RegisterPatientEntity>());
        }

        [Fact]
        public async void TestUpdatePatient()
        {
            var patientService = ServiceGetter.GetController<PatientController>();
            var cancel = (new CancellationTokenSource()).Token;
            var upPatient = new UpdatePatientEntity
            {
                Id = registerPatient.Id,
                Name = registerPatient.Name,
                CurrentSex = "Male",
                CurrentHeight = registerPatient.CurrentHeight,
                CurrentWeight = registerPatient.CurrentWeight,
                Birthday = registerPatient.Birthday,
                Race = registerPatient.Race,
                ContactPhoneNumber = registerPatient.ContactPhoneNumber,
                RiskFactor = null
            };
            Assert.IsType<OkObjectResult>(await patientService.UpdatePatient(upPatient, cancel));
            Assert.Equivalent(upPatient.ToPatient(), (await patientService.GetPatient(upPatient.Id, cancel)).AssertOkResultAndGetReturn<RegisterPatientEntity>().ToPatient());
            Assert.IsType<OkObjectResult>(await patientService.DeletePatient(upPatient.Id, cancel));
            Assert.IsType<NotFoundObjectResult>(await patientService.GetPatient(upPatient.Id, cancel));
        }

        [Fact]
        public async void TestFilterPatient()
        {
            var patientService = ServiceGetter.GetController<PatientController>();
            var cancel = (new CancellationTokenSource()).Token;
            var filterBody = new PostDbFilter { Where = ["p => p.CurrentSex == \"Female\""], Page = new PostDbFilterPage { PageIndex = 0, PageSize = 10 } };
            patientService.Request.Body = new MemoryStream(Encoding.Unicode.GetBytes(JsonConvert.SerializeObject(filterBody)));
            Assert.Empty((await patientService.Filter(cancel)).AssertOkResultAndGetReturn<DbPage<RegisterPatientEntity[]>>().Value.Where(p => p.CurrentSex == "Male"));
        }

        private HttpStudy study = new HttpStudy
        {
            Id = Guid.Empty,
            PatientId = Guid.Empty,
            OperatorId = Guid.Empty
        };

        [Fact]
        public async void TestAddStudy()
        {
            var studyService = ServiceGetter.GetController<StudyController>();
            var cancel = (new CancellationTokenSource()).Token;
            study = new HttpStudy
            {
                Id = Guid.NewGuid(),
                PatientId = PatientId,
                OperatorId = OperatorId
            };
            Assert.IsType<OkObjectResult>(await studyService.AddStudy(study, cancel));
            Assert.Equivalent(study, (await studyService.GetStudy(study.Id, cancel)).AssertOkResultAndGetReturn<HttpStudy>());
        }

        [Fact]
        public async void TestDeleteStudy()
        {
            var studyService = ServiceGetter.GetController<StudyController>();
            var cancel = (new CancellationTokenSource()).Token;
            Assert.IsType<OkObjectResult>(await studyService.DeleteStudy(study.Id, cancel));
        }

       /* [Fact]
        public async void TestFindNotExistStudy()
        {
            var studyService = ServiceGetter.GetController<StudyController>();
            var cancel = (new CancellationTokenSource()).Token;
            Assert.IsType<NotFoundObjectResult>(await studyService.GetStudy(study.Id, cancel));
        }
*/
        private ScanSchema.Scan scan = new ScanSchema.Scan
        {
            Id = Guid.NewGuid(),
            Name = "test",
            ScanType = ScanType.FullBody.ToString(),
            ScanLengthMm = 100,
            ScanWidthMm = 100
        };

        [Fact]
        public async void TestAddScan()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var scanService = ServiceGetter.GetController<ScanController>();
            scan = new ScanSchema.Scan
            {
                Id = Guid.NewGuid(),
                Name = "test",
                ScanType = ScanType.LeftForearm.ToString(),
                ScanLengthMm = 100,
                ScanWidthMm = 100
            };
            Assert.IsType<OkObjectResult>(await scanService.AddScan(scan, cancel));
            Assert.Equivalent(scan, (await scanService.GetScan(scan.Id, cancel)).AssertOkResultAndGetReturn<HttpScan>().ToScan());
        }
        [Fact]
        public async void TestInvalidStopScan()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var scanService = ServiceGetter.GetController<ScanController>();
            var scanFlowService = ServiceGetter.GetController<ForearmScanFlowController>();

            Assert.IsNotType<OkObjectResult>(scanFlowService.StopScan(scan.Id));
        }

        [Fact]
        public async void TestStartAndValidStopScan()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var scanService = ServiceGetter.GetController<ScanController>();
            var scanFlowService = ServiceGetter.GetController<ForearmScanFlowController>();
            Assert.IsType<OkObjectResult>(await scanFlowService.StartScan(scan.Id, cancel));
            Assert.IsType<OkObjectResult>(scanFlowService.StopScan(scan.Id));
        }

        private readonly Guid studyId = Guid.NewGuid();
        private readonly Guid scanId = Guid.NewGuid();

        [Fact]
        public async void TestRecon()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var scanFlowService = ServiceGetter.GetController<ForearmScanFlowController>();
            Assert.IsType<OkObjectResult>(await scanFlowService.StartScan(scanId, cancel));

            var reconService = ServiceGetter.GetService<ReconService>();

            await reconService.BmdImageStream()
                .Select(s => s.Item2.BmdImage)
                .Do(Assert.NotNull)
                .FirstAsync();
        }

        [Fact]
        public async void TestStorage()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var storage = ServiceGetter.GetService<LocalStorage.LocalStorage>();
            var imgData = File.OpenRead("./img.data");
            var imgMeta = JsonConvert.DeserializeObject<IStorage.Image.ImageMeta>(File.ReadAllText("./img.meta"));
            var imgId = Guid.NewGuid();
            var saverRet = await storage.Storage.Image.Save.SaveImageAsync(new(
                imageMeta: imgMeta,
                imageBlobParameters: new(
                    dataStream: imgData,
                    blob: new(
                        id: imgId,
                        blobType: BlobType.HQLImage,
                        description: "a test image"
                        )
                    )
                ), cancel);

            var findImg = await storage.Storage.Image.Find.FindImageByIdAsync(saverRet.Image.Id, cancel);
            imgData.Position = 0;
            Assert.Equal(findImg.Blob.Stream.ToByteArray(), imgData.ToByteArray());
            Assert.Equal(findImg.Image, imgMeta);
        }

        private AnalysisSchema.Analysis analyze = new AnalysisSchema.Analysis
        {
            Id = Guid.Empty,
            OperatorId = Guid.Empty,
            Type = ""
        };

        [Fact]
        public async void TestAddAnalyze()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var analyzeService = ServiceGetter.GetService<AnalyzeController>();
            var analyzeAlgService = ServiceGetter.GetService<AnalysisController>();
            analyze = new AnalysisSchema.Analysis
            {
                Id = scanId,
                OperatorId = OperatorId,
                Type = "LeftForearm"
            };

            Assert.IsType<OkObjectResult>(await analyzeService.AddAnalyze(analyze, cancel));
            Assert.Equal(analyze, (await analyzeService.GetAnalyze(analyze.Id, cancel)).AssertOkResultAndGetReturn<HttpAnalyze>().ToAnalyze());
        }


        [Fact]
        public async void TestUpdateAnalyze()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var analyzeService = ServiceGetter.GetService<AnalyzeController>();
            var analyzeAlgService = ServiceGetter.GetService<AnalysisController>();

            analyze.Type = "RightForearm";
            Assert.IsType<OkObjectResult>(await analyzeService.UpdateAnalyze(analyze, cancel));
            Assert.Equal(analyze, (await analyzeService.GetAnalyze(analyze.Id, cancel)).AssertOkResultAndGetReturn<HttpAnalyze>().ToAnalyze());
        }
        [Fact]
        public async void TestStartAnalyze()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var analyzeService = ServiceGetter.GetService<AnalyzeController>();
            var analyzeAlgService = ServiceGetter.GetService<AnalysisController>();

            var start = await analyzeAlgService.StartFullAnalysis(PatientId, studyId, scanId, analyze.Id, ScanType.FullBody.ToString(), cancel);
            Assert.True(start);

            (await analyzeService.GetPatientAnalyzeHistory(PatientId, cancel)).AssertOkResultAndGetReturn<HttpPatientAnalyzeHistory>();
        }

        [Fact]
        public async void TestPatientHHistory()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var analyzeService = ServiceGetter.GetService<AnalyzeController>();
            var analyzeAlgService = ServiceGetter.GetService<AnalysisController>();

            var hist = (await analyzeService.GetPatientAnalyzeHistory(PatientId, cancel)).AssertOkResultAndGetReturn<HttpPatientAnalyzeHistory>();
            Assert.NotEmpty(hist.AnalyzeResults);
        }

        [Fact]
        public async void TestPrintReport()
        {
            var reportPrintService = ServiceGetter.GetService<PrintService>();
            await reportPrintService.PrintReport(scanId);
            var invalidId = Guid.NewGuid();
            await Assert.ThrowsAnyAsync<Exception>(async () => await reportPrintService.PrintReport(invalidId));
        }

        [Fact]
        public void TestCamera()
        {
            var cameraService = ServiceGetter.GetService<ICamera>();
            cameraService.OpenCamera();
            Thread.Sleep(TimeSpan.FromSeconds(10));
            cameraService.CloseCamera();
        }

        public dynamic TubeProtocol;
        public interface IDetector
        {

        };

        private DetectorInit detectorInit;

        [Fact]
        public async void TestDoDetect()
        {
            var cancel = (new CancellationTokenSource()).Token;

            var detector = ServiceGetter.GetService<DeviceClient>();
            detectorInit = new DetectorInit
            {
                SnapLowTimeMs = TimeSpan.FromMilliseconds(2250),
                SnapHighTimeMs = TimeSpan.FromMilliseconds(85000),
                TubePayload = new TubePayload
                {
                    EnergyLowKV = 40,
                    EnergyHighKV = 80,
                    //EnergySwitchTime = TimeSpan.FromMilliseconds(3000),
                    EnergyLowExplosureTime = TimeSpan.FromMilliseconds(3000),
                    EnergyHighExplosureTime = TimeSpan.FromMilliseconds(3000),
                    EnergyLowElectricCurrentMA = 0.45,
                    EnergyHighElectricCurrentMA = 0.45
                }
            };

            Assert.IsType<DetectorReturn>(await detector.DoDetect(detectorInit, cancel));
        }

        [Fact]
        public async void TestStopDetect()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var detector = ServiceGetter.GetService<DeviceClient>();

            await detector.StopDetect(cancel);
        }

        [Fact]
        public async void TestInvalidEnergyLowExplosureTimeDetect()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var detector = ServiceGetter.GetService<DeviceClient>();
            detectorInit = detectorInit with { TubePayload = detectorInit.TubePayload with { EnergyLowExplosureTime = TimeSpan.MaxValue } };
            await Assert.ThrowsAsync<Exception>(async () => await detector.DoDetect(detectorInit, cancel));
        }

        [Fact]
        public async void TestInvalidEnergyHighExplosureTimeDetect()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var detector = ServiceGetter.GetService<DeviceClient>();
            detectorInit = detectorInit with { TubePayload = detectorInit.TubePayload with { EnergyHighExplosureTime = TimeSpan.MaxValue } };
            await Assert.ThrowsAsync<Exception>(async () => await detector.DoDetect(detectorInit, cancel));
        }

        [Fact]
        public async void TestInvalidEnergyLowKVDetect()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var detector = ServiceGetter.GetService<DeviceClient>();
            detectorInit = detectorInit with { TubePayload = detectorInit.TubePayload with { EnergyLowKV = 1000 } };
            await Assert.ThrowsAsync<Exception>(async () => await detector.DoDetect(detectorInit, cancel));
        }


        [Fact]
        public async void TestInvalidEnergyHighKVDetect()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var detector = ServiceGetter.GetService<DeviceClient>();
            detectorInit = detectorInit with { TubePayload = detectorInit.TubePayload with { EnergyHighKV = 1000 } };
            await Assert.ThrowsAsync<Exception>(async () => await detector.DoDetect(detectorInit, cancel));
        }

        [Fact]
        public async void TestInvalidEnergyLowElectricCurrentMADetect()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var detector = ServiceGetter.GetService<DeviceClient>();
            detectorInit = detectorInit with { TubePayload = detectorInit.TubePayload with { EnergyLowElectricCurrentMA = 1000 } };
            await Assert.ThrowsAsync<Exception>(async () => await detector.DoDetect(detectorInit, cancel));
        }

        [Fact]
        public async void TestInvalidEnergyHighElectricCurrentMADetect()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var detector = ServiceGetter.GetService<DeviceClient>();
            detectorInit = detectorInit with { TubePayload = detectorInit.TubePayload with { EnergyHighElectricCurrentMA = 1000 } };
            await Assert.ThrowsAsync<Exception>(async () => await detector.DoDetect(detectorInit, cancel));
        }

        [Fact]
        public async void TestInvalidSnapLowTimeMsDetect()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var detector = ServiceGetter.GetService<DeviceClient>();
            detectorInit = detectorInit with { SnapLowTimeMs = detectorInit.TubePayload.EnergyLowExplosureTime.Add(TimeSpan.FromSeconds(1)) };
            await Assert.ThrowsAsync<Exception>(async () => await detector.DoDetect(detectorInit, cancel));
        }

        [Fact]
        public async void TestInvalidSnapHighTimeMsDetect()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var detector = ServiceGetter.GetService<DeviceClient>();
            detectorInit = detectorInit with { SnapHighTimeMs = detectorInit.TubePayload.EnergyHighExplosureTime.Add(TimeSpan.FromSeconds(1)) };
            await Assert.ThrowsAsync<Exception>(async () => await detector.DoDetect(detectorInit, cancel));
        }
    }
}
