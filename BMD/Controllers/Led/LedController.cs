using BMD.Forearm.Led;
using DataModel;
using LinqToDB;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Controllers.Led;

[ApiController]
[Route("api/[controller]")]
public class LedController(LedService ledService, BmdDb db): ControllerBase
{
    [HttpGet("state")]
    public async Task<DeviceInfo?> GetDeviceInfo(CancellationToken token)
    {
        return await ledService.ReadLedDeviceInfo(token);
    }

    [HttpGet("setting")]
    public async Task<int> GetLedSetting(CancellationToken token)
    {
        return await db.GetTable<SystemSchema.LedLightLevel>().Select(s => s.Level).SingleAsync(token);
    }

    [HttpPost("turn-on")]
    public async Task TurnOnLed(CancellationToken token)
    {
        var level = await db.GetTable<SystemSchema.LedLightLevel>().Select(s => s.Level).SingleAsync(token);
        
        ledService.SetLightLevel((ushort)level);
    }

    [HttpPost("turn-off")]
    public void TurnOffLed()
    {
        ledService.SetLightLevel(0);
    }
    
    [HttpPost("set-level")]
    public async Task SetLightLevel([FromBody] ushort level, CancellationToken token)
    {
        await db.GetTable<SystemSchema.LedLightLevel>().Set(s => s.Level, level)
            .UpdateAsync(token);
        
        ledService.SetLightLevel(level);
    }
}