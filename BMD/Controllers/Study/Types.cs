using BMD.Analysis;
using BMD.Analysis.AnalysisType;
using BMD.Controllers.Scan;
using DataModel;
using LinqToDB;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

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
        public double? PatientArmLength { get; init; }
        public required Guid OperatorId { get; init; }
        public Guid? RequestingDoctorId { get; init; }
        public Guid? RequestingDepartmentId { get; init; }
        public Guid? RiskFactorId { get; init; }
        public DateTimeOffset? CreatedAt { get; init; }
        public HttpProtocolScan[]? Protocols { get; init; }
        public bool? IsAnalysed { get; init; }
    }

    public record TimeRangeFilter
    {
        public required DateTime Start { get; init; }
        public required DateTime End { get; init; }
    }
    public record ExportStudyFilter
    {
        // public required DateTime Start { get; init; }
        // public required DateTime End { get; init; }
        public string? HospitalName { get; init; }  // 医院名称1
        public string? PatientId { get; init; } // 患者ID2
        public DateTimeOffset? RegistrationTime { get; init; } // 患者登记时间3
        public string? PatientName { get; init; } // 患者姓名4
        public DateTimeOffset? Birthday { get; init; } // 出生日期5
        public float? PatientHeight { get; init; } // 身高6
        public float? PatientWeight { get; init; } // 体重7
        public string? PatientSex { get; init; } // 性别8
        public string? Race { get; init; } // 族裔9
        public string? RiskFactor { get; set; } // 10风险因素
        public string? ExaminationPart { get; init; } // 检查部位11
        public DateTimeOffset? ExaminationTime { get; init; } // 检查时间12
        public double? Radius33BoneDensity { get; set; }
        public double? TValue { get; set; }
        public double? ZValue { get; set; }

        public string? Result { get; set; } // 结果
        // FRAX结果
        public required double? MajorOsteoporotic { get; init; }
        public required double? HipFracture { get; init; }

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
                    scan.ScanType,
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
                                (prev, curr) =>
                                {
                                    if (curr.First()?.ProtocolId == Guid.Empty)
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
                                    var protocolScan = new HttpProtocolScan
                                    {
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
                PatientArmLength = study.PatientArmLength??patient.CurrentArmLength,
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
                PatientArmLength = study.PatientArmLength,
                OperatorId = study.OperatorId,
                RequestingDoctorId = study.RequestingDoctorId,
                RequestingDepartmentId = study.RequestingDepartmentId,
                RiskFactorId = study.RiskFactorId,
                CreatedAt = study.CreatedAt,
                Protocols = protocolScans,
                IsAnalysed = isAnalysed
            };

        }


        public static IQueryable<ExportStudyFilter?> GetExportStudyDataByTimeRange(this IQueryable<StudySchema.Study> studyQuery, BmdDb db, DateTime start, DateTime end)
        {
            var chinaZone = TimeZoneInfo.FindSystemTimeZoneById("China Standard Time");
            var query =
                from study in studyQuery
                where study.CreatedAt >= start && study.CreatedAt <= end
                join patient in db.Patient.Patients on study.PatientId equals patient.Id
                join riskFactor_ in db.Patient.RiskFactors on study.RiskFactorId equals riskFactor_.Id into riskFactorList
                from riskFactor in riskFactorList.DefaultIfEmpty()
                join sp_ in db.Protocol.StudyProtocols on study.Id equals sp_.StudyId into sps
                from sp in sps.DefaultIfEmpty()
                join protocol_ in db.Protocol.Protocols on sp.ProtocolId equals protocol_.Id into protocolList
                from protocol in protocolList.DefaultIfEmpty()
                join ps_ in db.Scan.ProtocolScans on protocol.Id equals ps_.ProtocolId into pss
                from ps in pss.DefaultIfEmpty()
                join scan_ in db.Scan.Scans on ps.ScanId equals scan_.Id into scanList
                from scan in scanList.DefaultIfEmpty()
                join sr_ in db.Scan.ScanResults on scan.Id equals sr_.Id into srList
                from scanResult in srList.DefaultIfEmpty()
                join sa_ in db.Analysis.ScanAnalyses on scan.Id equals sa_.ScanId into saList
                from scanAnalysis in saList.DefaultIfEmpty()
                join ar_ in db.Analysis.AnalysisResults on scanAnalysis.AnalysisId equals ar_.Id into arList
                orderby study.CreatedAt
                from analysisResult in arList.DefaultIfEmpty()


                let hospital = db.System.DefaultSettings.FirstOrDefault()//获取医院第一条数据

                select new
                {
                    HospitalName = hospital.HospitalName,
                    PatientId = patient.ExternalId,
                    RegistrationTime = patient.RegisterTime,
                    PatientName = patient.Name,
                    Birthday = patient.Birthday,
                    PatientHeight = study.PatientHeight ?? patient.CurrentHeight,
                    PatientWeight = study.PatientWeight ?? patient.CurrentWeight,
                    PatientSex = study.PatientSex ?? patient.CurrentSex,
                    Race = patient.Race,
                    RiskFactor = riskFactor.RiskFactors,
                    ExaminationPart = scan.Name,
                    ExaminationTime = study.CreatedAt,
                    ResultJson = analysisResult != null ? analysisResult.Result : null
                };

            // 在内存中处理JSON解析
            var resultList = query.AsEnumerable()
                .Select(item =>
                {
                    double? tvalue = null;
                    double? zvalue = null;
                    double? bmd = null;
                    string riskFactorText = null;
                    if (item.ResultJson == null)
                    {
                        return null;
                    }

                    IAnalysisResult resultObj = null;
                    try
                    {
                        resultObj = JsonConvert.DeserializeObject<IAnalysisResult>(item.ResultJson);
                        var radius33 = resultObj switch
                        {
                            ForearmAysResult r => r.BoneDensity.Radius33,
                            _ => throw new Exception("Not forearm ays result")
                        };


                        tvalue = radius33.Tvalue;
                        zvalue = radius33.Zvalue;
                        bmd = radius33.BMD;

                    }
                    catch
                    {
                        // 忽略解析错误
                        return null;
                    }


                    // 解析 RiskFactor 并转为中文，仅保留为 true 的字段
                    if (!string.IsNullOrEmpty(item.RiskFactor))
                    {
                        try
                        {
                            var rfObj = JsonConvert.DeserializeObject<JObject>(item.RiskFactor);

                            // 中英文字段映射
                            var rfMap = new Dictionary<string, string>
                            {
                                { "CurrentSmoking", "吸烟者(目前吸烟者)" },
                                { "Glucocorticoids", "糖皮质激素(慢性)" },
                                { "PreviousFracture", "骨折史(成人)" },
                                { "ChronicAlcoholism", "酒(每天30毫升纯酒精以上)" },
                                { "ParentFracturedHip", "家族病史(父母髋部骨折)" },
                                { "RheumatoidArthritis", "风湿性关节炎" },
                                { "SecondaryOsteoporosis", "继发性骨质疏松" }
                            };

                            var trueFactors = rfMap
                                    .Where(kv => rfObj[kv.Key]?.Value<bool>() == true)
                                    .Select(kv => kv.Value)
                                    .ToList();

                            riskFactorText = trueFactors.Any() ? string.Join(", ", trueFactors) : "无";
                        }
                        catch
                        {
                            
                        }
                    }

                    string sexText = item.PatientSex switch
                    {
                        "Male" => "男",
                        "Female" => "女",
                        "Other" => "其他",
                        _ => item.PatientSex 
                    };
                    
                    string raceText = item.Race switch
                    {
                        "Yellow" => "亚洲",
                        "White" => "欧洲",
                        "Black" => "非洲",
                        _ => item.Race 
                    };



                    return new ExportStudyFilter
                    {
                        HospitalName = item.HospitalName,
                        PatientId = item.PatientId,
                        // RegistrationTime = item.RegistrationTime,
                        RegistrationTime = TimeZoneInfo.ConvertTime(item.RegistrationTime, chinaZone),
                        PatientName = item.PatientName,
                        // Birthday = item.Birthday,
                        Birthday = TimeZoneInfo.ConvertTime(item.Birthday, chinaZone),
                        PatientHeight = item.PatientHeight,
                        PatientWeight = item.PatientWeight,
                        PatientSex = sexText,
                        Race = raceText,
                        RiskFactor = riskFactorText,
                        ExaminationPart = item.ExaminationPart,
                        // ExaminationTime = item.ExaminationTime,
                        ExaminationTime = TimeZoneInfo.ConvertTime(item.ExaminationTime, chinaZone),
                        Radius33BoneDensity = bmd,
                        TValue = tvalue,
                        ZValue = zvalue,
                        MajorOsteoporotic = resultObj.FractureRisk?.TenYearFractureProbability.MajorOsteoporotic,
                        HipFracture = resultObj.FractureRisk?.TenYearFractureProbability.HipFracture
                    };
                }).ToList();

            return resultList.AsQueryable();
        }





    }
}
