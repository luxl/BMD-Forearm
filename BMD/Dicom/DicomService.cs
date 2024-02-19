using BMD.Image;
using DataModel;
using FellowOakDicom;
using FellowOakDicom.Network;
using FellowOakDicom.Network.Client;
using LinqToDB;
using Storage;
using System.IO.Compression;

namespace BMD.Dicom
{
    public class DicomService(BmdDb db, LocalStorage.LocalStorage storage, ILogger<DicomService> logger) : IDicomService
    {
        public async Task ExportDicomByStudy(Guid studyId, Stream stream, CancellationToken cancel)
        {
            logger.LogInformation($"ExportDicomByStudy : studyId {studyId}");
            var protocols = await (
                from studyProtocol in db.Protocol.StudyProtocols
                where studyProtocol.StudyId == studyId
                select studyProtocol.ProtocolId
                ).ToArrayAsync(cancel);

            var dicoms = new List<SingleDicomFileInfo>();

            foreach (var protocol in protocols)
            {
                dicoms = dicoms.Concat(await ExportDicomByProtocol(protocol, studyId.ToString(), cancel)).ToList();
            }

            await ZipDicomFilesToStream(stream, dicoms);

            logger.LogInformation($"ExportDicomByStudy done");
        }
        public async Task ExportDicomByProtocol(Guid protocolId, Stream outStream, CancellationToken cancel)
        {
            await ZipDicomFilesToStream(outStream, await ExportDicomByProtocol(protocolId, "", cancel));
        }


        private async Task<IEnumerable<SingleDicomFileInfo>> ExportDicomByProtocol(Guid protocolId, string dirName, CancellationToken cancel)
        {
            logger.LogInformation($"ExportDicomByProtocol : protocolId {protocolId}");

            var target = await (
                from protocol in db.Protocol.Protocols
                where protocol.Id == protocolId
                join protoScan in db.Scan.ProtocolScans on protocol.Id equals protoScan.ProtocolId
                where protoScan.ProtocolId == protocolId
                select new { protocol.Name, protoScan.ScanId }
                ).ToArrayAsync(cancel);

            var dicoms = new List<SingleDicomFileInfo>();

            foreach (var t in target)
            {
                dicoms = dicoms.Concat(await ExportFullDicomsByScan(t.ScanId, Path.Combine(dirName, $"protocol-{t.Name}-{protocolId}"), cancel)).ToList();
            }
            logger.LogInformation($"ExportDicomByProtocol : done");
            return dicoms;
        }

        private static DicomDataset InitDicomDataset(ImageSchema.Image image3D)
        {
            var endian = image3D.DataType.First();
            var syntax = endian == '<' ? DicomTransferSyntax.ExplicitVRLittleEndian : DicomTransferSyntax.ExplicitVRBigEndian;
            return (new DicomDataset(syntax)).AddOrUpdate(DicomTag.SpecificCharacterSet, "ISO_IR 192");
        }

        internal record SingleDicomFileInfo
        {
            public required string FileName { get; set; }
            public required DicomFile FileContent { get; set; }
        }

        private async Task ZipDicomFilesToStream(Stream outStream, IEnumerable<SingleDicomFileInfo> files)
        {
            logger.LogInformation($"ZipDicomFilesToStream start");

            using var archive = new ZipArchive(outStream, ZipArchiveMode.Create, true);
            foreach (var item in files)
            {
                var file = archive.CreateEntry(item.FileName);
                file.ExternalAttributes |= Convert.ToInt32("664", 8) << 16;

                await using var entryStream = file.Open();
                await item.FileContent.SaveAsync(entryStream);
            }
            logger.LogInformation($"ZipDicomFilesToStream done");
        }

        public async Task ExportFullDicomsByScan(Guid scanId, Stream outStream, CancellationToken cancel)
        {
            await ZipDicomFilesToStream(outStream, await ExportFullDicomsByScan(scanId, "", cancel));
        }

        private async Task<SingleDicomFileInfo[]> ExportFullDicomsByScan(Guid scanId, string dirName, CancellationToken cancel)
        {
            logger.LogInformation($"ExportFullDicomsByScan scanId {scanId}");

            var highDicom = await ExportDicomByScan(scanId, true, dirName, cancel);
            var lowDicom = await ExportDicomByScan(scanId, false, dirName, cancel);

            logger.LogInformation($"ExportFullDicomsByScan done");
            return [highDicom, lowDicom];
        }

        public async Task ExportDicomByScan(Guid scanId, Stream outStream, bool isHigh, CancellationToken cancel)
        {
            logger.LogInformation($"ExportDicomByScan scanId {scanId} {(isHigh ? "high" : "low")}");

            var dicom = await ExportDicomByScan(scanId, isHigh, "", cancel);
            logger.LogInformation($"ExportDicomByScan done");
            await ZipDicomFilesToStream(outStream, new SingleDicomFileInfo[] { dicom });
        }

        private async Task<SingleDicomFileInfo> ExportDicomByScan(Guid scanId, bool isHighEnergy, string dirName, CancellationToken cancel)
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

            var requiredData = await (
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
                select new { scan, scanProcess, index = protoScan.Index, protocol, study, studyProcess, patient, @operator }).SingleAsync(cancel);

            var systemData =
                await db.System.Infos.SingleAsync(cancel);
            var defSetting =
                await db.System.DefaultSettings.SingleAsync(cancel);

            await using var imgDataStream = await storage.Storage.Image.Find.FindImageDataByIdAsync(targetImage.image.Id, cancel);
            var imgData = await imgDataStream.ToArrayAsync(cancel);

            var dataset =
                InitDicomDataset(targetImage.image)
                .AddSOP()
                .AddPatientInfo(requiredData.study, requiredData.patient)
                .AddStudyInfo(requiredData.study, requiredData.studyProcess)
                .AddSeriesInfo(requiredData.protocol, requiredData.scan, requiredData.index, requiredData.scanProcess, requiredData.@operator)
                .AddGeneralEquipment(systemData, defSetting)
                .AddGeneralImage(requiredData.scanProcess)
                .AddImagePixel(targetImage.image, targetImage.affine, targetImage.shape, imgData);

            var file = new DicomFile(dataset);
            var scanDir = Path.Combine(dirName, $"scan-{requiredData.scan.ScanType}-{scanId}");

            return new SingleDicomFileInfo
            {
                FileName = Path.Combine(scanDir, $"{requiredData.patient.Name}-{DateTime.Now.ToString("yyyymmddhhmmss")}-{(isHighEnergy ? "骨密度" : "身体成分")}.dcm"),
                FileContent = file
            };
        }

        public record PacsConfig
        {
            public required string ServerAETitle { get; set; } = null!;
            public required string ServerName { get; set; } = null!;
            public required ushort Port { get; set; }
            public required string Host { get; set; } = null!; 
            public required string? ClientAETitle { get; set; }
            public required string? ClientName { get; set; }
        }

        public async Task<PacsConfig> GetPacsConfig(CancellationToken cancel)
        {
            var dicomSettings = await db.System.DicomSettings.SingleAsync(cancel);

            if (dicomSettings.ServerAETitle == null
                || dicomSettings.ServerName == null
                || dicomSettings.Port == null
                || dicomSettings.Host == null
                || dicomSettings.ClientAETitle == null
                || dicomSettings.ClientName == null)
            {
                var msg = "Pacs server config is empty";
                logger.LogError(msg);
                throw new Exception(msg);
            }
            return new PacsConfig
            {
                ServerAETitle = dicomSettings.ServerAETitle,
                ServerName = dicomSettings.ServerName,
                Port = dicomSettings.Port.Value,
                Host = dicomSettings.Host,
                ClientAETitle = dicomSettings.ClientAETitle,
                ClientName = dicomSettings.ClientName,
            };
        }

        public async Task UploadDicom(DicomFile dicomFile, CancellationToken cancel)
        {
            var pacsconfig = await GetPacsConfig(cancel);
            logger.LogInformation($"Begin upload to PACS[ip: {pacsconfig.Host}, port: {pacsconfig.Port}, AETitle: {pacsconfig.ServerAETitle}]");
            var client = DicomClientFactory.Create(pacsconfig.Host, pacsconfig.Port, false, pacsconfig.ClientAETitle ?? "Innray BMD", pacsconfig.ServerAETitle);
            client.NegotiateAsyncOps();

            await client.AddRequestAsync(new DicomCStoreRequest(dicomFile));

            await client.SendAsync(cancel);
            logger.LogInformation("Upload to PACS complete!");
        }

        public async Task<bool> CheckPacsConnection(PacsConfig pacsconfig, CancellationToken cancel)
        {
            try
            {
                logger.LogInformation($"Begin echo to PACS[ip: {pacsconfig.Host}, port: {pacsconfig.Port}, AETitle: {pacsconfig.ServerAETitle}]");
                var client = DicomClientFactory.Create(pacsconfig.Host, pacsconfig.Port, false, pacsconfig.ClientAETitle ?? "Innray BMD", pacsconfig.ServerAETitle);
                client.NegotiateAsyncOps();
                await client.AddRequestAsync(new DicomCEchoRequest());
                await client.SendAsync();
                logger.LogInformation($"Ok echo to PACS[ip: {pacsconfig.Host}, port: {pacsconfig.Port}, AETitle: {pacsconfig.ServerAETitle}]");
                return true;
            }
            catch
            {
                logger.LogInformation($"Fail echo to PACS[ip: {pacsconfig.Host}, port: {pacsconfig.Port}, AETitle: {pacsconfig.ServerAETitle}]");
                return false;
            }

        }

    }
}
