using BMD.Forearm.Camera;
using Microsoft.AspNetCore.Mvc;


namespace BMD.Controllers.Camera;

[ApiController]
[Route("api/[controller]")]

public class CameraController : ControllerBase
{
    private readonly ICamera _camera;

    public CameraController(ICamera camera)
    {
        _camera = camera;
    }

    [HttpPost("open")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void OpenCamera()
    {
        _camera.OpenCamera();
    }

    [HttpPost("close")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void CloseCamera()
    {
        _camera.CloseCamera();
    }
}


