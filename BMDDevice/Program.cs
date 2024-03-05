using BMD.Forearm.Tube;
using BMDDevice.Service.Detector;

var builder = WebApplication.CreateSlimBuilder(args);

//builder.Services.AddCameraService();

builder.Services.AddDetectorService();
builder.Services.AddTubePortControlService();

var app = builder.Build();

//app.MapCameraApi();
app.MapDetectorApi();

app.MapGet("api/heartbeat", () => Results.Ok());
app.Run();

