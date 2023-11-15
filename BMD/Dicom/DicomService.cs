using BMD.Image;
using BMD.Recon;
using DataModel;
using FellowOakDicom;
using LinqToDB;
using Storage;
using System.Collections.Generic;
using System.IO.Compression;
using static DataModel.StudySchema;

namespace BMD.Dicom
{
    public class DicomService : IDicomService
    {
        private readonly BmdDb db;
        private readonly LocalStorage.LocalStorage storage;
        public DicomService(BmdDb db, IConfiguration config)
        {
            this.db = db;
            var storePath = config
                .GetSection("Storage")
                .GetValue<string>("LocalStoragePath") ?? throw new Exception("Storage: LocalStoragePath is null");
            var storeDir = new DirectoryInfo(storePath);

            storage = new LocalStorage.LocalStorage(
                new(
                    dB: db,
                    storageDirectory: storeDir
                ));
        }

        public async Task ExportDicomByStudy(Guid studyId, Stream stream, CancellationToken cancel)
        {
            var protocols = await (
                from studyProtocol in db.Protocol.StudyProtocols
                where studyProtocol.StudyId == studyId
                select studyProtocol.ProtocolId
                ).ToArrayAsync(cancel);

            foreach (var p in protocols)
            {
                await ExportDicomByProtocol(p, stream, cancel);
            }
        }

        public async Task ExportDicomByProtocol(Guid protocolId, Stream stream, CancellationToken cancel)
        {
            var scans = await (
                from protoScan in db.Scan.ProtocolScans
                where protoScan.ProtocolId == protocolId
                select protoScan.ScanId
                ).ToArrayAsync(cancel);

            foreach(var s in scans )
            {
                await ExportFullDicomsByScan(s, stream, cancel);
            }
        }

        private static DicomDataset InitDicomDataset(ImageSchema.Image image3D)
        {
            var endian = image3D.DataType.First();
            var syntax = endian == '<' ? DicomTransferSyntax.ExplicitVRLittleEndian : DicomTransferSyntax.ExplicitVRBigEndian;
            return new DicomDataset(syntax);
        }

        internal record SingleDicomFileInfo
        {
            public required string FileName { get; set; }
            public required DicomFile FileContent { get; set; }
        }

        private static async Task ZipDicomFilesToStream(Stream outStream, IEnumerable<SingleDicomFileInfo> files)
        {
            using var archive = new ZipArchive(outStream, ZipArchiveMode.Update, true);
            foreach (var item in files)
            {
                var file = archive.CreateEntry(item.FileName);
                file.ExternalAttributes |= Convert.ToInt32("664", 8) << 16;

                await using var entryStream = file.Open();
                await item.FileContent.SaveAsync(entryStream);
            }
        }

        public async Task ExportFullDicomsByScan(Guid scanId, Stream outStream, CancellationToken cancel)
        {
            var highDicom = await ExportDicomByScan(scanId, true, cancel);
            var lowDicom = await ExportDicomByScan(scanId, false , cancel);

            await ZipDicomFilesToStream(outStream, new SingleDicomFileInfo[] { highDicom, lowDicom });
        }

        public async Task ExportDicomByScan(Guid scanId, Stream outStream, bool isHigh, CancellationToken cancel)
        {
            var dicom = await ExportDicomByScan(scanId, isHigh, cancel);
            await ZipDicomFilesToStream(outStream,new SingleDicomFileInfo[] { dicom });
        }

        private async Task<SingleDicomFileInfo> ExportDicomByScan(Guid scanId, bool isHighEnergy, CancellationToken cancel)
        {
            var resImageQuery = 
                from scanResult in db.Scan.ScanResults
                where scanResult.Id == scanId
                join resultImage in db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals resultImage.Id
                select isHighEnergy ? resultImage.HighEnergyImageId : resultImage.LowEnergyImageId;

            var targetImage = await (
                from imgId in resImageQuery
                join image in db.Image.Images on imgId equals image.Id
                join affine in db.Image.ImageAffines on imgId equals affine.Id
                join shape in db.Image.ImageShapes on imgId equals shape.Id
                select new { image, affine, shape }).SingleAsync(cancel);

            var requiredData = await(
                from scan in db.Scan.Scans
                where scan.Id == scanId
                join scanProcessRelation in db.Process.ScanProcesses on scan.Id equals scanProcessRelation.ScanId
                join scanProcess in db.Process.Processes on scanProcessRelation.Id equals scanProcess.Id
                join protoScan in db.Scan.ProtocolScans on scan.Id equals protoScan.ScanId
                join protocol in db.Protocol.Protocols on protoScan.ProtocolId equals protocol.Id
                join studyProtocol in db.Protocol.StudyProtocols on protocol.Id equals studyProtocol.ProtocolId
                join study in db.Study.Studies on studyProtocol.StudyId equals study.Id
                join studyProcessRelation in db.Process.StudyProcesses on study.Id equals studyProcessRelation.StudyId
                join studyProcess in db.Process.Processes on studyProcessRelation.Id equals studyProcess.Id
                join patient in db.Patient.Patients on study.PatientId equals patient.Id
                join @operator in db.User.Workers on study.OperatorId equals @operator.Id
                select new { scan, scanProcess, index = protoScan.Index , protocol, study, studyProcess, patient, @operator }).SingleAsync(cancel);

            var systemData =
                await db.System.Infos.SingleAsync(cancel);
            var defSetting =
                await db.System.DefaultSettings.SingleAsync(cancel);

            await using var imgDataStream = await storage.Storage.Image.Find.FindImageDataByIdAsync(targetImage.image.Id, cancel);
            var imgData = await imgDataStream.ToArrayAsync(cancel);

            var dataset =
                InitDicomDataset(targetImage.image)
                .AddPatientInfo(requiredData.study, requiredData.patient)
                .AddStudyInfo(requiredData.study, requiredData.studyProcess)
                .AddSeriesInfo(requiredData.protocol, requiredData.scan, requiredData.index, requiredData.scanProcess, requiredData.@operator)
                .AddGeneralEquipment(systemData, defSetting)
                .AddGeneralImage(requiredData.scanProcess)
                .AddImagePixel(targetImage.image, targetImage.affine, targetImage.shape, imgData);

            var file = new DicomFile(dataset);
            return new SingleDicomFileInfo
            {
                FileName = $"{requiredData.study.Id}/{requiredData.protocol.Id}/{scanId}/{(isHighEnergy ? "high" : "low")}.dcm",
                FileContent = file
            };
        }
    }
}
