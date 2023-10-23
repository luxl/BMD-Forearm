using BMD.Activation;
using DataModel;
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

    public SystemController(
        ActivationService activationService)
    {
        _activationService = activationService;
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
}
