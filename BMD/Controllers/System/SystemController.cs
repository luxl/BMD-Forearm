using BMD.Activation;
using BMD.Controllers.System;
using BMD.Controllers.Tool;
using BMD.Dicom;
using Database.Tools;
using DataModel;
using DataModel.Types.Scan;
using HIS;
using HQLHttpLibrary;
using LinqToDB;
using LinqToDB.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SharpCompress;
using System.Text;
using BMD.DeviceControl;
using static DataModel.ProtocolSchema;

namespace BMD.Controllers.User.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SystemController(
    ActivationService activationService, BmdDb db, IDicomService dicomService, IFingerprint fingerprintService, IHis his) : ControllerBase
{
    [HttpGet("test-a")]
    [ActivationAuthorization(AdvanceFunctionality.A)]
    public IActionResult TestA()
    {
        return Ok();
    }

    [HttpGet("test")]
    [ActivationAuthorization]
    public IActionResult Test()
    {
        return Ok();
    }

    [HttpGet("his/version")]
    [AllowAnonymous]
    public async Task<IActionResult> GetDllVersion()
    {
        return Ok(his.GetDllInfo());
    }

    [HttpPost("check/pacs/connection")]
    [ActivationAuthorization]
    public async Task<IActionResult> CheckPacsConnection([FromBody] DicomService.PacsConfig connectionChecker, CancellationToken cancel)
    {
        return Ok(await dicomService.CheckPacsConnection(connectionChecker, cancel));
    }

    [HttpGet("activation/status")]
    [AllowAnonymous]
    public async Task<IActionResult> ActivationStatus()
    {
        await fingerprintService.CalculateFingerprint();
        return Ok(await activationService.CheckActivationStatus());
    }

    public record ActivateProductInput
    {
        public required string Token { get; init; }
    }

    [HttpPost("activation/activate")]
    [AllowAnonymous]
    public async Task<IActionResult> ActivateProduct([FromBody] ActivateProductInput token)
    {
        var status = await activationService.UpdateActivationToken(token.Token);
        return Ok(status);
    }

    [HttpGet("product-serial-number")]
    [AllowAnonymous]
    public async Task<IActionResult> GetProductSerialNumber()
    {
        await fingerprintService.CalculateFingerprint();
        return Ok(fingerprintService.FingerprintResult);
    }

    [HttpGet("info")]
    [AllowAnonymous]
    public async Task<IActionResult> GetSystemInfo()
    {
        var info = await db.System.Infos.FirstOrDefaultAsync();
        return Ok(info);
    }

    [HttpGet("setting/functional")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(FunctionalSettings))]
    public async Task<IActionResult> GetFunctionalSetting(CancellationToken token)
    {
        var templateSetting = await
            (from template in
                 db.Protocol.OriginalProtocolTemplates
                    .Select(t => new CustomProtocolTemplate { Id = t.Id, CreatedAt = DateTimeOffset.MinValue })
                    .Concat(
                        db.Protocol.CustomProtocolTemplates.OrderBy(t => t.CreatedAt))
             join disTemplate in db.Protocol.DisplayableProtocolTemplates on template.Id equals disTemplate.Id into dts
             from t in dts.DefaultIfEmpty()
             join protocol in db.Protocol.Protocols on template.Id equals protocol.Id
             select new ProtocolTemplatesSetting
             {
                 Protocol = protocol,
                 IsDisplayable = t != null
             }).ToArrayAsync(token);

        var analyzeSetting = await db.System.AnalyzeSettings.FirstAsync(token);
        var reportSetting = await db.System.ReportSettings.FirstAsync(token);
        var functionalSetting = new FunctionalSettings
        {
            ProtocolTemplatesSetting = templateSetting,
            AnalyzeSetting = analyzeSetting,
            ReportSetting = reportSetting

        };
        return Ok(functionalSetting);
    }

    [HttpPut("setting/functional")]
    public async Task<IActionResult> SetFunctionalSetting([FromBody] FunctionalSettings functionalSettings, CancellationToken token)
    {
        await using var trans = await db.BeginTransactionAsync(token);

        await functionalSettings.ReportSetting.UpdateDbAsync(db, token);
        await functionalSettings.AnalyzeSetting.UpdateDbAsync(db, token);

        await db.Protocol.DisplayableProtocolTemplates.DeleteAsync(token);

        var displayableTemplates =
            functionalSettings
                .ProtocolTemplatesSetting
                .Where(t => t.IsDisplayable)
                .Select(t => new ProtocolSchema.DisplayableProtocolTemplate { Id = t.Protocol.Id });

        await db.Protocol.DisplayableProtocolTemplates.BulkCopyAsync(displayableTemplates, token);
        await trans.CommitAsync(token);
        return Ok();
    }

    [HttpGet("setting/template/available-scans")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanType[]))]
    public async Task<IActionResult> GetAvailableScans(CancellationToken token)
    {
        var scans = await (
            from template in db.Protocol.OriginalProtocolTemplates
            join protocol in db.Protocol.Protocols on template.Id equals protocol.Id
            join protocolScan in db.Scan.ProtocolScans on protocol.Id equals protocolScan.ProtocolId
            join scan in db.Scan.Scans on protocolScan.ScanId equals scan.Id
            select Enum.Parse<ScanType>(scan.ScanType)).ToArrayAsync(token);

        var scanSet = scans.Distinct().ToArray();
        return Ok(scanSet);
    }

    private record HelpTemplate
    {
        public required ProtocolSchema.Protocol Protocol { get; set; }
        public required DateTimeOffset CreatedAt { get; set; }
        public required int Index { get; set; }
        public required ScanSchema.Scan Scan { get; set; }
        public required string ReportTemplate { get; set; }
    }

    private static IQueryable<Template> GetCustomTemplateQuery(BmdDb db)
    {
        var temp =
            from t in db.Protocol.CustomProtocolTemplates
            join protocol in db.Protocol.Protocols on t.Id equals protocol.Id
            join protocolScan in db.Scan.ProtocolScans on protocol.Id equals protocolScan.ProtocolId
            join scan in db.Scan.Scans on protocolScan.ScanId equals scan.Id
            join protocolReportTemplate in db.Report.ProtocolReportTemplates on protocol.Id equals protocolReportTemplate.ProtocolId
            join reportTemplate in db.Report.ReportTemplates on protocolReportTemplate.TemplateId equals reportTemplate.Id
            select new HelpTemplate
            {
                Protocol = protocol,
                CreatedAt = t.CreatedAt,
                Index = protocolScan.Index,
                Scan = scan,
                ReportTemplate = reportTemplate.TemplateJson
            };

        var result =
            from t in temp.AsEnumerable<HelpTemplate>()
            group t by t.Protocol.Id into templateGroup
            select new Template
            {
                Protocol = templateGroup.First().Protocol,
                CreatedAt = templateGroup.First().CreatedAt,
                ReportTemplate = templateGroup.First().ReportTemplate,
                TemplateScans = templateGroup.Select(t => new TemplateScan
                {
                    Index = t.Index,
                    Scan = Enum.Parse<ScanType>(t.Scan.ScanType)
                }).OrderBy(t => t.Index)
            };
        return result.AsQueryable();
    }

    [HttpPost("setting/template/filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<Template[]>))]
    public async Task<IActionResult> GetCustomProtocolTemplate(CancellationToken cancel)
    {
        using StreamReader reader = new(Request.Body, Encoding.UTF8);
        var temps = await GetCustomTemplateQuery(db).ToArrayAsync(cancel);
        return await ControllerTool.FilterMethod(reader, temps.AsQueryable(), fl => fl.OrderByDescending(f => f.CreatedAt), cancel);
    }

    [HttpPost("setting/template")]
    [ActivationAuthorization]
    public async Task<IActionResult> AddProtocolTemplate([FromBody] Template template, CancellationToken cancel)
    {
        await using var trans = await db.BeginTransactionAsync(cancel);
        await template.AddToDb(db, cancel);
        await trans.CommitAsync(cancel);
        return Ok();
    }

    [HttpPut("setting/template")]
    [ActivationAuthorization]
    public async Task<IActionResult> UpdateProtocolTemplate([FromBody] Template template, CancellationToken cancel)
    {
        await using var trans = await db.BeginTransactionAsync(cancel);
        await template.UpdateToDb(db, cancel);
        await trans.CommitAsync(cancel);
        return Ok();
    }

    private static async Task<OtherSettingsReader> GetOtherSetting(BmdDb db, CancellationToken cancel)
    {
        var defSetting = await db.System.DefaultSettings.SingleAsync(cancel);
        var hisSetting = await db.System.HisSettings.SingleAsync(cancel);
        var dicomSetting = await db.System.DicomSettings.SingleAsync(cancel);
        var info = await db.System.Infos.SingleAsync(cancel);

        return new OtherSettingsReader
        {
            SystemParameters = new HttpSystemSettingsReader
            {
                ProductSerialNumber = info.ProductSerialNumber,
                HospitalName = defSetting.HospitalName,
                AutoQaReportPrint = defSetting.QaAutoPrintReport,
                AutoQaLogSave = defSetting.QaAutoSaveLog,
                QaLogSavePath = defSetting.QaLogSavePath,
            },
            HisSettings = new HttpHisSettings
            {
                ConnectionString = hisSetting.ConnectionString
            },
            DicomSettings = new HttpDicomSettings
            {
                DicomSavePath = dicomSetting.DicomSavePath,
                ServerAETitle = dicomSetting.ServerAETitle,
                ServerName = dicomSetting.ServerName,
                Port = dicomSetting.Port,
                Host = dicomSetting.Host,
                ClientAETitle = dicomSetting.ClientAETitle,
                ClientName = dicomSetting.ClientName,
            }
        };
    }

    [HttpGet("setting/other")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(OtherSettingsReader))]
    public async Task<IActionResult> GetOtherSettings(CancellationToken cancel)
    {
        return Ok(await GetOtherSetting(db, cancel));
    }
    [HttpPut("setting/other")]
    [ActivationAuthorization]
    public async Task<IActionResult> UpdateOtherSetting([FromBody] OtherSettingsSaver otherSettingsSaver, CancellationToken cancel)
    {
        await using var trans = await db.BeginTransactionAsync(cancel);
        await otherSettingsSaver.SaveToDbAsync(db, cancel);
        await trans.CommitAsync(cancel);

        //his.Connect(otherSettingsSaver.HisSettings.ConnectionString);

        return Ok();
    }

    private static async Task<MaintainanceSettings> GetMaintainanceSetting(BmdDb db, CancellationToken cancel)
    {
        var funcSetting = await db.System.MaintainanceFunctionalSettings.SingleAsync(cancel);
        return new MaintainanceSettings
        {
            FunctionalSettings = new HttpMaintainanceFunctionalSettings { EnforceQaDaily = funcSetting.EnforceQaDaily },
        };
    }
    [HttpGet("setting/maintainance")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(MaintainanceSettings))]
    public async Task<IActionResult> GetMaintainanceSettings(CancellationToken cancel)
    {
        return Ok(await GetMaintainanceSetting(db, cancel));
    }
    [HttpPut("setting/maintainance")]
    [ActivationAuthorization]
    public async Task<IActionResult> UpdateMaintainanceSettings([FromBody] MaintainanceSettings maintainanceSettings, CancellationToken cancel)
    {
        await using var trans = await db.BeginTransactionAsync(cancel);
        await maintainanceSettings.SaveToDbAsync(db, cancel);
        await trans.CommitAsync(cancel);

        return Ok();
    }
}
