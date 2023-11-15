using BMD.Controllers.Scan;
using DataModel;
using HQLHttpLibrary;
using LinqToDB;
using Newtonsoft.Json;

namespace BMD.Controllers.Study
{
    public record HttpProtocolScan
    {
        public required Guid ProtocolId { get; set; }
        public required string ProtocolName { get; set; }
        public HttpScanImageResult[]? Scans { get; init; }

    }
    public record HttpStudy
    {
        public required Guid Id { get; init; }
        public required Guid PatientId { get; init; }
        public byte? PatientAge { get; init; }
        public string? PatientSex { get; init; }
        //public required DataModel.Types.Patient.Sex? PatientSex { get; init; }
        public float? PatientHeight { get; init; }
        public float? PatientWeight { get; init; }
        public required Guid OperatorId { get; init; }
        public Guid? RequestingDoctorId { get; init; }
        public Guid? RequestingDepartmentId { get; init; }
        public Guid? RiskFactorId { get; init; }
        public DateTimeOffset? CreatedAt { get; init; }
        public HttpProtocolScan[]? Protocols { get; init; }
        public bool? IsAnalysed { get; init; }
    }

    public static class Types
    {
        public static IQueryable<HttpStudy> GetHttpStudys(this IQueryable<StudySchema.Study> studyQuery, BmdDb db, bool containScanResult)
        {
            var scanResultQuery = containScanResult == true ? db.Scan.ScanResults : db.Scan.ScanResults.IgnoreElements();
            var resultEnergyImageQuery = containScanResult == true ? db.Scan.ResultEnergyImages : db.Scan.ResultEnergyImages.IgnoreElements();

            var fullInfo =
                from study in studyQuery
                join sp_ in db.Protocol.StudyProtocols on study.Id equals sp_.StudyId into sps
                from sp in sps.DefaultIfEmpty()
                join protocol_ in db.Protocol.Protocols on sp.ProtocolId equals protocol_.Id into protocolList
                from protocol in protocolList.DefaultIfEmpty()
                join ps_ in db.Scan.ProtocolScans on protocol.Id equals ps_.ProtocolId into pss
                from ps in pss.DefaultIfEmpty()
                join scan_ in db.Scan.Scans on ps.ScanId equals scan_.Id into scanList
                from scan in scanList.DefaultIfEmpty()
                join sr_ in scanResultQuery on scan.Id equals sr_.Id into srList
                from scanResult in srList.DefaultIfEmpty()
                join rei in resultEnergyImageQuery on scanResult.ResultEnergyImageId equals rei.Id into reis
                from resultEnergyImage in reis.DefaultIfEmpty()
                join sa_ in db.Analysis.ScanAnalyses on scan.Id equals sa_.ScanId into saList
                from scanAnalisis in saList.DefaultIfEmpty()
                join ar_ in db.Analysis.AnalysisResults on scanAnalisis.AnalysisId equals ar_.Id into arList

                select new 
                { 
                    study, 
                    ProtocolId = protocol.Id, 
                    ProtocolName = protocol.Name, 
                    ScanId = scan.Id, 
                    ScanName = scan.Name, 
                    scan.ScanType , 
                    scanResult, 
                    resultEnergyImage, 
                    isAnalysed = arList.Any() 
                };

            var result =
                 from f in fullInfo.AsEnumerable()
                 group f by f.ProtocolId into protocolGroup
                 select protocolGroup.DefaultIfEmpty() into nullableProtocolGroup
                 group nullableProtocolGroup by nullableProtocolGroup.First().study.Id into studyProtocolGroup
                 select studyProtocolGroup.DefaultIfEmpty() into nullableStudyProtocolGroup
                 select
                    nullableStudyProtocolGroup
                        .First()
                        .First()
                        .study
                        .ToHttpStudy(
                            nullableStudyProtocolGroup.Aggregate(
                                Array.Empty<HttpProtocolScan>().AsEnumerable(),
                                (prev,curr) =>
                                {
                                    if(curr.First()?.ProtocolId == Guid.Empty)
                                    {
                                        return prev;
                                    }

                                    var scans =
                                        curr.Aggregate(
                                            Array.Empty<HttpScanImageResult>().AsEnumerable(),
                                            (prev, curr) => curr.ScanType == null || curr.ScanName == null ? prev : prev.Append(new HttpScanImageResult
                                            {
                                                Id = curr.ScanId,
                                                Name = curr.ScanName,
                                                Type = curr.ScanType,
                                                Result = curr.scanResult?.ToHttpScanResult(curr.resultEnergyImage)
                                            }));
                                    var protocolScan = new HttpProtocolScan {
                                        ProtocolId = curr.First().ProtocolId,
                                        ProtocolName = curr.First().ProtocolName,
                                        Scans = scans?.ToArray()
                                    };
                                    return prev.Append(protocolScan);

                                }).ToArray(),
                            nullableStudyProtocolGroup
                                .First()
                                .First()
                                .isAnalysed
                     );

            return result.AsQueryable();
        }

        public static IQueryable<HttpScanImageResult> GetStudyFullResultImagesByStudy(this IQueryable<StudySchema.Study> studyQuery, BmdDb db)
        {
            var result =
                from study in studyQuery
                join sp_ in db.Protocol.StudyProtocols on study.Id equals sp_.StudyId into sps
                from sp in sps.DefaultIfEmpty()
                join protocol_ in db.Protocol.Protocols on sp.ProtocolId equals protocol_.Id into protocolList
                from protocol in protocolList.DefaultIfEmpty()
                join ps_ in db.Scan.ProtocolScans on protocol.Id equals ps_.ProtocolId into pss
                from ps in pss.DefaultIfEmpty()
                join scan in db.Scan.Scans on ps.ScanId equals scan.Id //into scanList
                                                                       //from scan in scanList.DefaultIfEmpty()
                join sr_ in db.Scan.ScanResults on scan.Id equals sr_.Id into srList
                from scanResult in srList.DefaultIfEmpty()
                join rei in db.Scan.ResultEnergyImages on scanResult.ResultEnergyImageId equals rei.Id into reis
                from resultEnergyImage in reis.DefaultIfEmpty()

                select new HttpScanImageResult
                {
                    Id = scan.Id,
                    Name = scan.Name,
                    Type = scan.ScanType,
                    Result = scanResult == null ? null : scanResult.ToHttpScanResult(resultEnergyImage)
                };

            return result;
        }

        public static async Task<StudySchema.Study> ToStudy(this HttpStudy study, BmdDb db, CancellationToken cancel = default)
        {
            var patient = await db.Patient.Patients.Where(p => p.Id == study.PatientId).SingleAsync(cancel);

            var createAt = study.CreatedAt ?? DateTimeOffset.UtcNow;

            return new StudySchema.Study
            {
                Id = study.Id,
                PatientId = study.PatientId,
                PatientAge = study.PatientAge ?? (byte)(createAt.UtcDateTime.Year - patient.Birthday.UtcDateTime.Year),
                PatientSex = study.PatientSex ?? patient.CurrentSex,
                PatientHeight = study.PatientHeight ?? patient.CurrentHeight,
                PatientWeight = study.PatientWeight ?? patient.CurrentWeight,
                OperatorId = study.OperatorId,
                RequestingDoctorId = study.RequestingDoctorId,
                RequestingDepartmentId = study.RequestingDepartmentId,
                RiskFactorId = study.RiskFactorId,
                CreatedAt = createAt,
            };
        }

        public static HttpStudy ToHttpStudy(this StudySchema.Study study, HttpProtocolScan[]? protocolScans, bool isAnalysed)
        {
            return new HttpStudy
            {
                Id = study.Id,
                PatientId = study.PatientId,
                PatientAge = study.PatientAge,
                PatientSex = study.PatientSex,
                PatientHeight = study.PatientHeight,
                PatientWeight = study.PatientWeight,
                OperatorId = study.OperatorId,
                RequestingDoctorId = study.RequestingDoctorId,
                RequestingDepartmentId = study.RequestingDepartmentId,
                RiskFactorId = study.RiskFactorId,
                CreatedAt = study.CreatedAt,
                Protocols = protocolScans,
                IsAnalysed = isAnalysed
            };
        }
    }
}
