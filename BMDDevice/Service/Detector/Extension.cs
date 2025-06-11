using BMD.Forearm.Tube;
using Microsoft.AspNetCore.Mvc;

namespace BMDDevice.Service.Detector;

public static class Extension
{
    public static IServiceCollection AddDetectorService(this IServiceCollection services)
    {
        services.AddSingleton<DetectorControl>();
        // services.AddSingleton<IDetector<VidDetectorInit, VidDetectorReturn>, VidDetectorService>();
        services.AddSingleton<IDetector<VidDetectorInit, VidDetectorReturn>, DetectorV2Service>(); // 二代探测器
        return services;
    }

    public static IResult CatchProblem(Func<IResult> handler)
    {
        try
        {
            return handler();
        }
        catch (Exception ex)
        {
            return Results.Problem(ex.Message);
        }
    }

    public static async Task<IResult> CatchProblem(Func<Task<IResult>> handler)
    {
        try
        {
            return await handler();
        }
        catch (Exception ex)
        {
            return Results.Problem(ex.Message);
        }
    }

    public static IResult StopDetect([FromServices] IDetector<VidDetectorInit, VidDetectorReturn> detector)
    => CatchProblem(() =>
    {
        detector.StopDetect();
        return Results.Ok();
    });

    public static IResult RemoveRawData([FromRoute] Guid scanId) => CatchProblem(() =>
    {
        var dir = Directory.CreateDirectory($"C:\\ProgramData\\Innoray\\BMD\\rawdata\\{scanId}");
        dir.Delete(true);
        
        return Results.Ok();
    });

    public static Task<IResult> DoVidDetectJson([FromServices] IDetector<VidDetectorInit, VidDetectorReturn> detector, [FromBody] VidDetectorInit initParam)
    => CatchProblem(async () =>
    {
        var result = await detector.DoDetect(initParam);
        return Results.Ok(result);
    });

    public static Task<IResult> DoVidDetect([FromServices] IDetector<VidDetectorInit, VidDetectorReturn> detector, [FromBody] VidDetectorInit initParam)
    => CatchProblem(async () =>
    {
        try
        {
            var result = await detector.DoDetect(initParam);
            var msgpkResult = MessagePack.MessagePackSerializer.Serialize(result);
            return Results.Bytes(msgpkResult);
        }
        catch (Exception e)
        {
            Console.WriteLine(e.ToString());
            throw;
        }

    });

    // public static IResult Example()
    // {
    //     var ex = new TubePayload
    //     {
    //         EnergyLowKV = 45,
    //         EnergyHighKV = 70,
    //         EnergySwitchTime = TimeSpan.FromMilliseconds(0),
    //         EnergyLowExplosureTime = TimeSpan.FromMilliseconds(2800),
    //         EnergyHighExplosureTime = TimeSpan.FromMilliseconds(2200),
    //         EnergyLowElectricCurrentMA = 0.45,
    //         EnergyHighElectricCurrentMA = 0.25
    //     };
    //     return Results.Ok(new VidDetectorInit
    //     {
    //         ScanId = Guid.NewGuid(),
    //         FrameRate = 10,
    //         TubePayload = ex,
    //         InterestedFrameNumber = [41, 42, 43, 44, 88, 89, 90, 91]
    //     });
    // }

    public static WebApplication MapDetectorApi(this WebApplication app)
    {
        app.Services.GetRequiredService<DetectorControl>();
        app.Services.GetRequiredService<IDetector<VidDetectorInit, VidDetectorReturn>>();

        app.MapPost("/api/vid/detector/do/json", DoVidDetectJson);
        app.MapPost("/api/vid/detector/do", DoVidDetect);

        app.MapPost("/api/detector/remove/{scanId}", RemoveRawData);
        app.MapPost("/api/detector/close", StopDetect);
        // app.MapPost("/api/detector/example", Example);
        return app;
    }
}