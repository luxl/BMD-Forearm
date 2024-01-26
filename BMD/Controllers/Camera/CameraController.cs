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

    /*    [HttpGet("info")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
        unsafe public void InfoCamera()
        {
            int bFind = 3;

            OKDEVTYPE? pDevInfo = null;

            int cn = OkApi.okGetBoardName(&pDevInfo, &bFind);
        }*/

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


