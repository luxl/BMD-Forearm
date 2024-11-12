using BMD.Forearm.Led;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Controllers.Led;

[ApiController]
[Route("api/[controller]")]
public class LedController(LedService ledService): ControllerBase
{
    [HttpGet("state")]
    public async Task<DeviceInfo?> GetDeviceInfo(CancellationToken token)
    {
        return await ledService.ReadLedDeviceInfo(token);
    }

    [HttpPost("turn-on")]
    public void TurnOnLed()
    {
        ledService.SetLightLevel(60);
    }

    [HttpPost("turn-off")]
    public void TurnOffLed()
    {
        ledService.SetLightLevel(0);
    }
    
    [HttpPost("set-level")]
    public void SetLightLevel([FromBody] ushort level)
    {
        ledService.SetLightLevel(level);
    }
}