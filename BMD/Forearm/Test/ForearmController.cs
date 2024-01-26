using BMD.Forearm.Scan;
using BMD.SignalRHub;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Forearm.Test;

[ApiController]
[AllowAnonymous]
[Route("api/[controller]")]

public class ForearmController : ControllerBase
{


    public readonly ScanService testDetector;
    public ForearmController(IPushVideo pushVideo, IConfiguration config)
    {
    }

    [HttpPost("tube/open")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void OpenTube()
    {
    }

    [HttpPost("tube/start")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void OpenTube([FromBody] TubePayload payload)
    {
    }

    [HttpPost("tube/stop")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void StopTube()
    {
    }

    [HttpPost("tube/close")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void CloseTube()
    {
    }

    [HttpPost("camera/open")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void OpenCamera()
    {
    }

    [HttpPost("camera/close")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void CloseCamera()
    {
    }
}

