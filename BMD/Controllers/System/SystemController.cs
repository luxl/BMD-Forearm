using BMD.Activation;
using BMD.Controllers.System;
using DataModel;
using LinqToDB;
using LinqToDB.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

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
    public async Task<IActionResult> GetFunctionalSetting(CancellationToken token)
    {
        var displayableTemplates = await
            (from template in _db.Protocol.DisplayableProtocolTemplates
             join protocol in _db.Protocol.Protocols on template.Id equals protocol.Id
             select protocol).ToArrayAsync(token);

        var hides = await
            (from template in _db.Protocol.OriginalProtocolTemplates.Concat<ProtocolSchema.ProtocolTemplate>(_db.Protocol.CustomProtocolTemplates)
             join disTemplate in _db.Protocol.DisplayableProtocolTemplates on template.Id equals disTemplate.Id into dts
             from t in dts.DefaultIfEmpty()
             where t == null
             join protocol in _db.Protocol.Protocols on template.Id equals protocol.Id
               
             select protocol)
             .ToArrayAsync(token);

        var templateSetting = new ProtocolTemplatesSetting
        {
            Displays = displayableTemplates,
            Hides = hides,
        };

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
                .Displays
                .Select(t => new ProtocolSchema.DisplayableProtocolTemplate { Id = t.Id });

        await _db.Protocol.DisplayableProtocolTemplates.BulkCopyAsync(displayableTemplates, token);
        await trans.CommitAsync(token);
        return Ok();
    }
}
