using BMD.Activation;
using BMD.Controllers.Scan;
using BMD.Controllers.System;
using DataModel;
using DataModel.Types.Scan;
using LinqToDB;
using LinqToDB.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using static DataModel.ProtocolSchema;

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
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(HttpScan[]))]
    public async Task<IActionResult> GetAvailableScans(CancellationToken token)
    {
        var originalTemplate =
            from template in _db.Protocol.OriginalProtocolTemplates
            join protocol in _db.Protocol.Protocols on template.Id equals protocol.Id
            join protocolScan in _db.Scan.ProtocolScans on protocol.Id equals protocolScan.ProtocolId
            join scan in _db.Scan.Scans on protocolScan.ScanId equals scan.Id
            select scan;

        var scans = await originalTemplate.GetHttpScans(_db).ToArrayAsync(token);

        var scanSet = scans.DistinctBy(s => s.ScanType).ToArray();
        return Ok(scanSet);
    }


}
