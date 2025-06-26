using AForge.Video.DirectShow;
using BMD.Forearm.Tube;
using BMDDevice.Service.Detector;

var builder = WebApplication.CreateSlimBuilder(args);

//builder.Services.AddCameraService();

builder.Services.AddDetectorService();
builder.Services.AddTubePortControlService();

var app = builder.Build();

//app.MapCameraApi();
app.MapDetectorApi();

var devices = new FilterInfoCollection(FilterCategory.VideoInputDevice);
if (devices.Count == 0)
{
    throw new Exception("Detector not found");
}

FilterInfo[] deviceArray = new FilterInfo[devices.Count];
for (int i = 0; i < devices.Count; i++)
{
    deviceArray[i] = devices[i];
    Console.WriteLine(devices[i].MonikerString);
}

app.MapGet("api/heartbeat", () => Results.Ok());
app.Run();

