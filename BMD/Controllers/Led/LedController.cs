using System.Reactive.Linq;
using System.Reactive.Subjects;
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
        
        await ledService.SetLightLevel((ushort)level, token);
    }

    [HttpPost("turn-off")]
    public async Task TurnOffLed(CancellationToken token)
    {
        await ledService.SetLightLevel(0, token);
    }
    
    [HttpPost("set-level")]
    public async Task SetLightLevel([FromBody] ushort level, CancellationToken token)
    {
        // await db.GetTable<SystemSchema.LedLightLevel>().Set(s => s.Level, level)
        //     .UpdateAsync(token);
        //
        // await ledService.SetLightLevel(level, token);
        await ledService.SetLightLevelWithUpdateDb(level, token);
    }
}