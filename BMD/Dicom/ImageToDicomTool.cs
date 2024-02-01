using DataModel;
using FellowOakDicom;
using FellowOakDicom.Imaging;
using FellowOakDicom.IO.Buffer;
using LinqToDB;
using SixLabors.ImageSharp;
using SixLabors.ImageSharp.PixelFormats;
using SixLabors.ImageSharp.Processing;
using System.Runtime.CompilerServices;

namespace BMD.Dicom
{
    public static class ImageToDicomTool
    {
        private static DicomDataset DefDataset()
            => new DicomDataset(DicomTransferSyntax.ImplicitVRLittleEndian)
            .AddOrUpdate(DicomTag.SOPClassUID, DicomUID.SecondaryCaptureImageStorage)
            .AddOrUpdate(DicomTag.SOPInstanceUID, DicomUIDGenerator.GenerateDerivedFromUUID())
            .AddOrUpdate(DicomTag.MediaStorageSOPClassUID, DicomUID.SecondaryCaptureImageStorage)
            .AddOrUpdate(DicomTag.MediaStorageSOPInstanceUID, DicomUIDGenerator.GenerateDerivedFromUUID());

        public static async Task<DicomFile> ImageToDicom(byte[][] imageDatas, Guid protocolId, BmdDb db, CancellationToken cancel)
        {
            await File.WriteAllBytesAsync("C:\\Users\\abell\\Desktop\\Dev\\testsr\\y.png", imageDatas[0]);

            if (imageDatas.Length == 0)
            {
                throw new ArgumentNullException(nameof(imageDatas));
            }

            var reqStudyInfo = await (
                from protocol in db.Protocol.Protocols
                where protocol.Id == protocolId
                join report in db.Report.ProtocolReportTemplates on protocol.Id equals report.ProtocolId
                join studyProtocol in db.Protocol.StudyProtocols on report.ProtocolId equals studyProtocol.ProtocolId
                join study in db.Study.Studies on studyProtocol.StudyId equals study.Id
                join studyProcessRelation in db.Process.StudyProcesses on study.Id equals studyProcessRelation.StudyId
                join studyProcess in db.Process.Processes on studyProcessRelation.Id equals studyProcess.Id
                join patient in db.Patient.Patients on study.PatientId equals patient.Id
                join @operator in db.User.Workers on study.OperatorId equals @operator.Id
                select new { report, protocol, study, studyProcess, patient, @operator }).SingleAsync(cancel);
            var systemData =
                await db.System.Infos.SingleAsync(cancel);

            var defSetting =
                await db.System.DefaultSettings.SingleAsync(cancel);

            var nowDatetime = DateTimeOffset.Now.DateTime;

            var dataset =
                DefDataset()
                    .AddPatientInfo(reqStudyInfo.study, reqStudyInfo.patient)
                    .AddStudyInfo(reqStudyInfo.study, reqStudyInfo.studyProcess)
                    // series number 1 因为只有一个
                    .AddOTSeriesInfo(reqStudyInfo.protocol, reqStudyInfo.report.TemplateId.ConvertGuidToUuidInteger(), 1, nowDatetime, nowDatetime, reqStudyInfo.@operator)
                    .AddGeneralEquipment(systemData, defSetting)
                    .AddOrUpdate(DicomTag.AcquisitionDate, nowDatetime)
                    .AddOrUpdate(DicomTag.AcquisitionTime, nowDatetime)
                    .AddOrUpdate(DicomTag.InstanceNumber, 1)
                    .AddOrUpdate(DicomTag.PhotometricInterpretation, PhotometricInterpretation.Rgb.Value)
                    .AddOrUpdate(DicomTag.BitsAllocated, (ushort)8);

            using var fimage = SixLabors.ImageSharp.Image.Load(imageDatas[0]);
            var width = fimage.Width;
            var height = fimage.Height;

            var pixelData = DicomPixelData.Create(dataset, true);
            pixelData.BitsStored = 8;
            pixelData.SamplesPerPixel = 3;
            pixelData.HighBit = 7;
            pixelData.PixelRepresentation = PixelRepresentation.Unsigned;
            pixelData.PlanarConfiguration = PlanarConfiguration.Interleaved;
            pixelData.Width = (ushort)width;
            pixelData.Height = (ushort)height;

            // insert every image as a single frame
            foreach (var imgdata in imageDatas)
            {


                using var image = SixLabors.ImageSharp.Image.Load( imgdata);

                await image.SaveAsPngAsync("C:\\Users\\abell\\Desktop\\Dev\\testsr\\x.png");
                using var pixelImage = image.CloneAs<Rgb24>();

                // ensure every image has a same width and heigt
                // 这里会把图片拉伸，有可能以后需要修改这个
                pixelImage.Mutate(p => p.Resize(width, height));
                var pixelArray = new byte[pixelImage.Width * pixelImage.Height * Unsafe.SizeOf<Rgb24>()];

                pixelImage.CopyPixelDataTo(pixelArray);

                var fragment = new DicomOtherByteFragment(DicomTag.PixelData);
                fragment.Fragments.Add(EvenLengthBuffer.Create(new MemoryByteBuffer(pixelArray)));

                pixelData.AddFrame(new CompositeByteBuffer(fragment));
            }
            var res = new DicomFile(dataset);

            await res.SaveAsync("C:\\Users\\abell\\Desktop\\Dev\\testsr\\x.dcm");
            return res;
        }
    }
}
