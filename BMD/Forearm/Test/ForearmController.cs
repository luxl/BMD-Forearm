using BMD.Forearm.Camera;
using BMD.Forearm.Detector;
using BMD.Forearm.Tube;
using BMD.SignalRHub;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Forearm.Test;

[ApiController]
[AllowAnonymous]
[Route("api/[controller]")]

public class ForearmController : ControllerBase
{
    public readonly OkCameraService testCamera;
    public readonly TubePortControl testDetectorPort;

    public readonly DetectorService testDetector;
    public ForearmController(IPushVideo pushVideo, IConfiguration config)
    {
        testCamera = new(pushVideo);
        testDetectorPort = new TubePortControl(config);
        testDetector = new(pushVideo, testDetectorPort);
    }

    [HttpPost("tube/open")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void OpenTube()
    {
        testDetectorPort.OpenPort();
    }

    [HttpPost("tube/start")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void OpenTube([FromBody] TubePayload payload)
    {
        testDetectorPort.Start(payload);
    }

    [HttpPost("tube/stop")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void StopTube()
    {
        testDetectorPort.Stop();
    }

    [HttpPost("tube/close")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void CloseTube()
    {
        testDetectorPort.ClosePort();
    }

    [HttpPost("camera/open")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void OpenCamera()
    {
        testCamera.OpenCamera();
    }

    [HttpPost("camera/close")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void CloseCamera()
    {
        testCamera.CloseCamera();
    }
}

