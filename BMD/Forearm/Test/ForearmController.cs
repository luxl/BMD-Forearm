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
    public readonly CameraService testCamera;
    public readonly TubePortControl testDetectorPort;

    public readonly DetectorService testDetector;
    public ForearmController(IPushVideo pushVideo, IConfiguration config)
    {
        testCamera = new(pushVideo);
        testDetectorPort = new TubePortControl(config);
        testDetector = new(pushVideo, testDetectorPort);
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

