using BMD.Forearm.Camera;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Controllers.Camera;

[ApiController]
[Route("api/[controller]")]

public class CameraController(CameraService cameraService) : ControllerBase
{
    [HttpPost("open")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void OpenCamera()
    {
        cameraService.OpenCamera();
    }

    [HttpPost("close")]
    [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(void))]
    public void CloseCamera()
    {
        cameraService.CloseCamera();
    }
    
    // [HttpPost("set-property")]
    // public void SetCameraProperty(CameraSetting setting)
    // {
    //     cameraService.SetCameraProperty(setting);
    // }

    [HttpPost("set-property/{property}")]
    public bool SetCameraSingleProperty([FromRoute]string property, SingleItemSetting setting)
    {
        var propertyType = Enum.Parse<VideoProcAmpProperty>(property);
        return cameraService.SetSingleCameraProperty(propertyType, setting.Value, (VideoProcAmpFlags)setting.Flag);
    }
    
    [HttpGet("property")]
    public CameraSetting GetCameraProperty()
    {
        return cameraService.GetCameraSetting();
    }
}


