using BMD.DeviceControl;
using Microsoft.AspNetCore.Mvc;

namespace BMD.Controllers.Device;

[ApiController]
[Route("/api/device")]
public class DeviceController(FullBodyDeviceControl deviceControl): ControllerBase
{
    [HttpPost("shutdown")]
    public async Task ShutdownDevice(CancellationToken cancellationToken)
    {
        await deviceControl.ShutdownDevice(cancellationToken);
    }
    
    [HttpPost("reset-table-and-arm")]
    public async Task ResetTableAndArm(CancellationToken cancellationToken)
    {
        await deviceControl.ResetScanTable();
        await deviceControl.ResetScanArm();
    }
}