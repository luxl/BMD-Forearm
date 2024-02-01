using FellowOakDicom;

namespace BMD.Dicom
{
    public interface IDicomService
    {
        //public Task<Guid> ImportDicom(DicomFile dicom, CancellationToken cancel);
        public Task ExportDicomByStudy(Guid studyId, Stream stream, CancellationToken cancel);
        public Task ExportDicomByProtocol(Guid protocolId, Stream stream, CancellationToken cancel);
        public Task ExportFullDicomsByScan(Guid scanId, Stream outStream, CancellationToken cancel);
        public Task ExportDicomByScan(Guid scanId, Stream outStream, bool isHigh, CancellationToken cancel);
        public Task UploadDicom(DicomFile dicomFile, CancellationToken cancel);
    }
}
