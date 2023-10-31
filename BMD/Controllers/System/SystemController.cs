using BMD.Activation;
using BMD.Controllers.Protocol;
using BMD.Controllers.Scan;
using BMD.Controllers.System;
using BMD.Controllers.Tool;
using Database.Tools;
using DataModel;
using DataModel.Types.Scan;
using HQLHttpLibrary;
using LinqToDB;
using LinqToDB.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using SharpCompress;
using System.Text;
using static DataModel.ProtocolSchema;
using static LinqToDB.Reflection.Methods.LinqToDB.Insert;

namespace BMD.Controllers.User.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SystemController : ControllerBase
{
    private readonly ActivationService _activationService;
    private readonly BmdDb _db;
    public SystemController(
        ActivationService activationService, BmdDb db)
    {
        _activationService = activationService;
        _db = db;
    }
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

    [HttpGet("activation/status")]
    [AllowAnonymous]
    public async Task<IActionResult> ActivationStatus()
    {
        return Ok(await _activationService.CheckActivationStatus());
    }

    public record ActivateProductInput
    {
        public required string Token { get; init; }
    }

    [HttpPost("activation/activate")]
    [AllowAnonymous]
    public async Task<IActionResult> ActivateProduct([FromBody] ActivateProductInput token)
    {
        var status = await _activationService.UpdateActivationToken(token.Token);
        return Ok(status);
    }

    [HttpGet("product-serial-number")]
    [AllowAnonymous]
    public async Task<IActionResult> GetProductSerialNumber()
    {
        var result = await _activationService.GetSerialNumber();
        return Ok(result);
    }

    [HttpGet("setting/functional")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(FunctionalSettings))]
    public async Task<IActionResult> GetFunctionalSetting(CancellationToken token)
    {
        var templateSetting = await
            (from template in
                 _db.Protocol.OriginalProtocolTemplates
                    .Select(t => new CustomProtocolTemplate { Id = t.Id, CreatedAt = DateTimeOffset.MinValue })
                    .Concat(
                        _db.Protocol.CustomProtocolTemplates.OrderBy(t => t.CreatedAt))
             join disTemplate in _db.Protocol.DisplayableProtocolTemplates on template.Id equals disTemplate.Id into dts
             from t in dts.DefaultIfEmpty()
             join protocol in _db.Protocol.Protocols on template.Id equals protocol.Id
             select new ProtocolTemplatesSetting
             {
                 Protocol = protocol,
                 IsDisplayable = t != null
             }).ToArrayAsync(token);

        var analyzeSetting = await _db.System.AnalyzeSettings.FirstAsync(token);
        var reportSetting = await _db.System.ReportSettings.FirstAsync(token);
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
        await using var trans = await _db.BeginTransactionAsync(token);

        await functionalSettings.ReportSetting.UpdateDbAsync(_db, token);
        await functionalSettings.AnalyzeSetting.UpdateDbAsync(_db, token);

        await _db.Protocol.DisplayableProtocolTemplates.DeleteAsync(token);

        var displayableTemplates =
            functionalSettings
                .ProtocolTemplatesSetting
                .Where(t => t.IsDisplayable)
                .Select(t => new ProtocolSchema.DisplayableProtocolTemplate { Id = t.Protocol.Id });

        await _db.Protocol.DisplayableProtocolTemplates.BulkCopyAsync(displayableTemplates, token);
        await trans.CommitAsync(token);
        return Ok();
    }

    [HttpGet("setting/template/available-scans")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(ScanType[]))]
    public async Task<IActionResult> GetAvailableScans(CancellationToken token)
    {
        var scans = await(
            from template in _db.Protocol.OriginalProtocolTemplates
            join protocol in _db.Protocol.Protocols on template.Id equals protocol.Id
            join protocolScan in _db.Scan.ProtocolScans on protocol.Id equals protocolScan.ProtocolId
            join scan in _db.Scan.Scans on protocolScan.ScanId equals scan.Id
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
    private IQueryable<Template> GetCustomTemplateQuery(BmdDb db)
    {
        var temp =
            from t in db.Protocol.CustomProtocolTemplates
            join protocol in db.Protocol.Protocols on t.Id equals protocol.Id
            join protocolScan in db.Scan.ProtocolScans on protocol.Id equals protocolScan.ProtocolId
            join scan in db.Scan.Scans on protocolScan.ScanId equals scan.Id
            join protocolReportTemplate in db.Report.ProtocolReportTemplates on protocol.Id equals protocolReportTemplate.ProtocolId
            join reportTemplate in db.Report.ReportTemplates on protocolReportTemplate.TemplateId equals reportTemplate.Id
            select new HelpTemplate { 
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
                }).OrderBy(t=> t.Index)
            };
        return result.AsQueryable();
    }

    [HttpPost("setting/template/filter")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(DbPage<Template[]>))]
    public async Task<IActionResult> GetCustomProtocolTemplate(CancellationToken cancel)
    {
        using (StreamReader reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            var temps = await GetCustomTemplateQuery(_db).ToArrayAsync(cancel);
            return await ControllerTool.FilterMethod(reader, temps.AsQueryable(), fl => fl.OrderByDescending(f => f.CreatedAt), cancel);
        }
    }

    [HttpPost("setting/template")]
    public async Task<IActionResult> AddProtocolTemplate([FromBody] Template template, CancellationToken cancel)
    {        
        await using var trans = await _db.BeginTransactionAsync(cancel);
        await template.AddToDb(_db, cancel);
        await trans.CommitAsync(cancel);
        return Ok();
    }

    [HttpPut("setting/template")]
    public async Task<IActionResult> UpdateProtocolTemplate([FromBody] Template template, CancellationToken cancel)
    {
        await using var trans = await _db.BeginTransactionAsync(cancel);
        await template.UpdateToDb(_db, cancel);
        await trans.CommitAsync(cancel);
        return Ok();
    }
    private async Task<OtherSettingsReader> GetOtherSetting(BmdDb db, CancellationToken cancel)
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
                DicomSavePath = dicomSetting.DicomSavePath
            }
        };
    }
    [HttpGet("setting/other")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpSystemSettingsReader))]
    public async Task<IActionResult> GetOtherSettings(CancellationToken cancel)
    {
        return Ok(await GetOtherSetting(_db, cancel));
    }
    [HttpPut("setting/other")]
    public async Task<IActionResult> UpdateOtherSetting([FromBody] OtherSettingsSaver otherSettingsSaver, CancellationToken cancel)
    {
        await using var trans = await _db.BeginTransactionAsync(cancel);
        await otherSettingsSaver.SaveToDbAsync(_db, cancel);
        await trans.CommitAsync(cancel);
        return Ok();
    }
}
