/*using BMD.Forearm.Tube;
using DxMediaApiModule;
using Microsoft.AspNetCore.Mvc;
using System.Runtime.InteropServices;
using System.Text.Json;

namespace BMDDevice.Service.Camera;

public static class Extension
{
    public static IServiceCollection AddCameraService(this IServiceCollection services)
    {
        services.AddSingleton<ICamera, DxCameraService>();
        services.AddSingleton<IPushVideo, MokePushVideo>();

        return services;
    }

    public static IResult OpenCameraApi([FromServices] ICamera camera)
    {
        camera.OpenCamera();
        return Results.Ok();
    }
    public static IResult CloseCameraApi([FromServices] ICamera camera)
    {
        camera.CloseCamera();
        return Results.Ok();
    }
    public static IResult GetDeviceInfo()
    {
        int Size = Marshal.SizeOf(typeof(DxMediaApi.TDEVICE_TAG)) * 32;
        IntPtr videoDeviceBuf = Marshal.AllocHGlobal(Size);
        var deviceNum = 32;

        DxMediaApi.DXEnumVideoDevices(videoDeviceBuf, ref deviceNum);

        var deviceInfos = new DxMediaApi.TDEVICE_TAG[deviceNum];

        for (int j = 0; j < deviceNum; j++)
        {
            IntPtr VidBuf = new IntPtr(videoDeviceBuf.ToInt64() + Marshal.SizeOf(typeof(DxMediaApi.TDEVICE_TAG)) * j);
            var info = Marshal.PtrToStructure(VidBuf, typeof(DxMediaApi.TDEVICE_TAG));
            Console.WriteLine("find device");

            if(info != null)
            {
                Console.WriteLine("device not null");

                var devInfo = (DxMediaApi.TDEVICE_TAG)info;
                deviceInfos[j] = devInfo;

                Console.WriteLine($"no {devInfo.idx} name {devInfo.Name}");
            }
        }
        Marshal.FreeHGlobal(videoDeviceBuf);

        return Results.Ok(deviceInfos);
    }
    public static WebApplication MapCameraApi(this WebApplication app)
    {
        app.MapPost("/api/camera/open", OpenCameraApi);
        app.MapPost("/api/camera/close", CloseCameraApi);
        app.MapGet("/api/camera/devices", GetDeviceInfo);

        return app;
    }
}*/