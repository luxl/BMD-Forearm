using BMD.Analysis.Controllers;
using BMD.Controllers.Analyze;
using BMD.Controllers.Patient;
using BMD.Controllers.Scan;
using BMD.Controllers.Study;
using BMD.Controllers.User.Controllers;
using BMD.Forearm.Camera;
using BMD.Forearm.Detector;
using BMD.Forearm.Tube;
using BMD.Recon;
using BMD.Scan.Controller;
using Database.Tools;
using DataModel;
using DataModel.Types.Blob;
using DataModel.Types.Scan;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using Storage;
using System.Reactive.Linq;
using System.Text;
using static BMD.Controllers.User.Controllers.UserController;
using static DataModel.AnalysisSchema;
using static DataModel.StudySchema;
using static LinqToDB.Reflection.Methods.LinqToDB.Insert;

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
        [Fact]
        public async void TestLogin()
        {
            var loginService = ServiceGetter.GetController<UserController>();

            var registerUser = new RegisterUser
            {
                UserName = "Test",
                // invalid password
                Password = "password"
            };
            Assert.IsNotType<OkObjectResult>(await loginService.Register(registerUser));

            registerUser = registerUser with { Password = "AV@l1dP@ssword" };
            Assert.IsType<OkObjectResult>(await loginService.Register(registerUser));

            var loginUser = new LoginUser
            {
                UserName = registerUser.UserName,
                Password = registerUser.Password,
                RememberMe = false
            };
            Assert.IsType<OkObjectResult>(await loginService.Login(loginUser));
            Assert.IsType<OkObjectResult>(loginService.Check());
            Assert.IsType<OkObjectResult>(await loginService.Logout());
            Assert.IsType<UnauthorizedObjectResult>(loginService.Check());
            Assert.IsNotType<OkObjectResult>(await loginService.Login(loginUser with { Password = "Inv@lidPassw0rd!" }));
            Assert.IsType<OkObjectResult>(await loginService.Login(loginUser));
            Thread.Sleep(TimeSpan.FromHours(1));
            Assert.IsType<UnauthorizedObjectResult>(loginService.Check());
        }

        private readonly Guid PatientId = Guid.NewGuid();
        private readonly Guid OperatorId = Guid.NewGuid();

        [Fact]
        public async void TestPatient()
        {
            var patientService = ServiceGetter.GetController<PatientController>();
            var cancel = (new CancellationTokenSource()).Token;
            var registerPatient = new RegisterPatientEntity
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
            Assert.Equivalent(registerPatient,getPatient.AssertOkResultAndGetReturn<RegisterPatientEntity>());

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
            var filterBody = new PostDbFilter { Where = ["p => p.CurrentSex == \"Female\""], Page = new PostDbFilterPage { PageIndex = 0, PageSize = 10 } };
            patientService.Request.Body = new MemoryStream(Encoding.Unicode.GetBytes(JsonConvert.SerializeObject(filterBody)));
            Assert.Empty((await patientService.Filter(cancel)).AssertOkResultAndGetReturn<DbPage<RegisterPatientEntity[]>>().Value.Where(p => p.CurrentSex == "Male"));
        }

        [Fact]
        public async void TestStudy()
        {
            var studyService = ServiceGetter.GetController<StudyController>();
            var cancel = (new CancellationTokenSource()).Token;
            var study = new HttpStudy
            {
                Id = Guid.NewGuid(),
                PatientId = PatientId,
                OperatorId = OperatorId
            };
            Assert.IsType<OkObjectResult>(await studyService.AddStudy(study, cancel));
            Assert.Equivalent(study, (await studyService.GetStudy(study.Id, cancel)).AssertOkResultAndGetReturn<HttpStudy>());
            Assert.IsType<OkObjectResult>(await studyService.DeleteStudy(study.Id, cancel));
            Assert.IsType<NotFoundObjectResult>(await studyService.GetStudy(study.Id, cancel));
        }

        [Fact]
        public async void TestScan()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var scanService = ServiceGetter.GetController<ScanController>();
            var scanFlowService = ServiceGetter.GetController<ScanFlowController>();
            var scan = new ScanSchema.Scan
            {
                Id = Guid.NewGuid(),
                Name = "test",
                ScanType = ScanType.FullBody.ToString(),
                ScanLengthMm = 100,
                ScanWidthMm = 100
            };
            Assert.IsType<OkObjectResult>(await scanService.AddScan(scan, cancel));
            Assert.Equivalent(scan, (await scanService.GetScan(scan.Id, cancel)).AssertOkResultAndGetReturn<HttpScan>().ToScan());
            Assert.IsNotType<OkObjectResult>(scanFlowService.StopScan(scan.Id));
            Assert.IsType<OkObjectResult>(await scanFlowService.StartScan(scan.Id, cancel));
            Assert.IsType<OkObjectResult>(scanFlowService.PauseScan(scan.Id));
            Assert.IsType<OkObjectResult>(scanFlowService.ResumeScan(scan.Id));
            Assert.IsType<OkObjectResult>(scanFlowService.StopScan(scan.Id));
            Assert.IsNotType<OkObjectResult>(scanFlowService.ResumeScan(scan.Id));
            Assert.IsNotType<OkObjectResult>(scanFlowService.PauseScan(scan.Id));
        }

        private readonly Guid studyId = Guid.NewGuid();
        private readonly Guid scanId = Guid.NewGuid();

        [Fact]
        public async void TestRecon()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var scanFlowService = ServiceGetter.GetController<ScanFlowController>();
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
            var saverRet = await storage.Storage.Image.Save.SaveImageAsync(new (
                imageMeta: imgMeta,
                imageBlobParameters : new (
                    dataStream: imgData, 
                    blob: new (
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

        [Fact]
        public async void TestAnalyze()
        {
            var cancel = (new CancellationTokenSource()).Token;
            var analyzeService = ServiceGetter.GetService<AnalyzeController>();
            var analyzeAlgService = ServiceGetter.GetService<AnalysisController>();
            var analyze = new AnalysisSchema.Analysis
            {
                Id = scanId,
                OperatorId = OperatorId,
                Type = "Hand"
            };

            Assert.IsType<OkObjectResult>(await analyzeService.AddAnalyze(analyze, cancel));
            Assert.Equal(analyze, (await analyzeService.GetAnalyze(analyze.Id, cancel)).AssertOkResultAndGetReturn<HttpAnalyze>().ToAnalyze());
            analyze.Type = "FullBody";
            Assert.IsType<OkObjectResult>(await analyzeService.UpdateAnalyze(analyze, cancel));
            Assert.Equal(analyze, (await analyzeService.GetAnalyze(analyze.Id, cancel)).AssertOkResultAndGetReturn<HttpAnalyze>().ToAnalyze());

            var start = await analyzeAlgService.StartFullAnalysis(PatientId, studyId, scanId, analyze.Id, ScanType.FullBody.ToString(), cancel);
            Assert.True(start);

            (await analyzeService.GetPatientAnalyzeHistory(PatientId, cancel)).AssertOkResultAndGetReturn<HttpPatientAnalyzeHistory>();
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
        public void TestQA()
        {
            var cameraService = ServiceGetter.GetService<DxCameraService>();
            cameraService.OpenCamera();
            Thread.Sleep(TimeSpan.FromSeconds(10));
            cameraService.CloseCamera();
            var detector = ServiceGetter.GetService<DetectorService>();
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
            detector.StartDetect(ex);
            detector.StopDetect();
            detector.ReDetect();
            Assert.Equal(DetectorService.DeviationStatus.Ok, detector.CheckDeviation(0.009));
            Assert.Equal(DetectorService.DeviationStatus.Cali, detector.CheckDeviation(0.04));
            Assert.Equal(DetectorService.DeviationStatus.Fail, detector.CheckDeviation(0.2));
        }
    }
}
