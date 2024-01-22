using BMDControlClient;
using Google.Protobuf.WellKnownTypes;
using Grpc.Core;
using Polly;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using System.Threading.Channels;
using Grpc.Net.Client;
using Grpc.Net.Client.Configuration;
using Status = BMDControlClient.Status;

namespace BMD.DeviceControl;

public struct DeviceStatusStruct
{
    public double TablePosition;
    public double TableSpeed;
    public double ArmPosition;
    public double ArmSpeed;
    public bool IsTubeOn;
    public double TubeVoltage;
    public double TubeCurrent;
    public bool IsBeamLimiterOn;
    public bool IsScanning;
    public bool IsEmergencyStop;
}

public class FullBodyDeviceControl : BackgroundService
{
    private readonly ILogger<FullBodyDeviceControl> _logger;
    private readonly IConfiguration _configuration;

    private  ScanTable.ScanTableClient _scanTableClient;
    private  ScanArm.ScanArmClient _scanArmClient;
    private  Scanning.ScanningClient _scanningClient;
    private  Tube.TubeClient _tubeClient;
    private  Status.StatusClient _statusClient;
    private Keypad.KeypadClient _keypadClient;
    private GrpcChannel _channel;

    private readonly Subject<RawImageData> _imageDataSub = new();
    private readonly Subject<RowScanFinished> _rowScanDoneSub = new();
    private readonly Subject<ScanResult> _scanResultSub = new();
    private readonly Subject<DeviceStatus> _deviceStatusSub = new();

    private readonly Channel<DeviceStatus> _statusChannel = Channel.CreateBounded<DeviceStatus>(new BoundedChannelOptions(16)
    {
        AllowSynchronousContinuations = false,
        SingleReader = false,
        SingleWriter = true,
        FullMode = BoundedChannelFullMode.DropOldest
    });

    public FullBodyDeviceControl(ILogger<FullBodyDeviceControl> logger, IConfiguration configuration)
    {
        _logger = logger;
        _configuration = configuration;
        _channel = GetChannelFromAddress();
        _scanArmClient = new ScanArm.ScanArmClient(_channel);
        _scanTableClient = new ScanTable.ScanTableClient(_channel);
        _scanningClient = new Scanning.ScanningClient(_channel);
        _tubeClient = new Tube.TubeClient(_channel);
        _statusClient = new Status.StatusClient(_channel);
        _keypadClient = new Keypad.KeypadClient(_channel);
        ImageDataObservable = InitImageDataObservable();
        RowScanFinishedObservable = InitRowScanFinished();
        ScanResultObservable = InitScanResult();
        DeviceStatusObservable = InitDeviceStatus();
    }

    private GrpcChannel GetChannelFromAddress()
    {
        var addr = _configuration.GetSection("BmdGrpc").GetValue<string>("addr");
        if (addr is null)
        {
            throw new ArgumentException("BMD Grpc address can not be null.");
        }

        var grpcUri = new Uri(addr);
        var defaultMethodConfig = new MethodConfig
        {
            Names = { MethodName.Default },
            RetryPolicy = new RetryPolicy
            {
                MaxAttempts = 2,
                InitialBackoff = TimeSpan.FromMilliseconds(100),
                MaxBackoff = TimeSpan.FromMilliseconds(200),
                BackoffMultiplier = 2,
                RetryableStatusCodes = { StatusCode.Unavailable }
            }
        };

        var channel = GrpcChannel.ForAddress(grpcUri, new GrpcChannelOptions
        {
            ServiceConfig = new ServiceConfig { MethodConfigs = { defaultMethodConfig } }
        });
        return channel;
    }

    public IObservable<RawImageData> ImageDataObservable { get; }
    public IObservable<RowScanFinished> RowScanFinishedObservable { get; }
    public IObservable<ScanResult> ScanResultObservable { get; }
    public IObservable<DeviceStatus> DeviceStatusObservable { get; }

    // public FullBodyDeviceControl(Scanning.ScanningClient scanningClient, ScanTable.ScanTableClient scanTableClient, ScanArm.ScanArmClient scanArmClient, Tube.TubeClient tubeClient, Status.StatusClient statusClient, ILogger<FullBodyDeviceControl> logger)
    // {
    //     _scanningClient = scanningClient;
    //     _scanTableClient = scanTableClient;
    //     _scanArmClient = scanArmClient;
    //     _tubeClient = tubeClient;
    //     _statusClient = statusClient;
    //     _logger = logger;
    //     ImageDataObservable = InitImageDataObservable();
    //     RowScanFinishedObservable = InitRowScanFinished();
    //     ScanResultObservable = InitScanResult();
    //     DeviceStatusObservable = InitDeviceStatus();
    // }

    private async Task ListenRawImageData(CancellationToken cancel)
    {
        var policy = Policy.Handle<Exception>()
            .WaitAndRetryForeverAsync(_ => TimeSpan.FromSeconds(3), (exception, timespan) =>
            {
                // _logger.LogError("Disconnected from raw data stream. Reconnecting...");
            });


        await policy.ExecuteAsync(async cancellationToken =>
        {
            var x = _scanningClient.ImageData(new Empty(), cancellationToken: cancellationToken).ResponseStream.ReadAllAsync(cancellationToken);

            await foreach (var d in x.WithCancellation(cancellationToken))
            {
                _imageDataSub.OnNext(d);
            }
        }, cancel);
    }

    private async Task ListenRowScanFinished(CancellationToken cancel)
    {
        var policy = Policy.Handle<Exception>()
            .WaitAndRetryForeverAsync(_ => TimeSpan.FromSeconds(3), (exception, timespan) =>
            {
                // _logger.LogError("Disconnected from row scan result stream. Reconnecting...");
            });


        await policy.ExecuteAsync(async cancellationToken =>
        {
            var x = _scanningClient.RowScanResult(new Empty(), cancellationToken: cancellationToken).ResponseStream.ReadAllAsync(cancellationToken);

            await foreach (var d in x)
            {
                _rowScanDoneSub.OnNext(d);
            }
        }, cancel);
    }

    private async Task ListenScanResult(CancellationToken cancel)
    {
        var policy = Policy.Handle<Exception>()
            .WaitAndRetryForeverAsync(_ => TimeSpan.FromSeconds(3), (exception, timespan) =>
            {
                // _logger.LogError("Disconnected from scan result stream. Reconnecting...");
            });


        await policy.ExecuteAsync(async cancellationToken =>
        {
            var x = _scanningClient.ScanFinishedMessages(new Empty(), cancellationToken: cancellationToken).ResponseStream.ReadAllAsync(cancellationToken);

            await foreach (var d in x)
            {
                _scanResultSub.OnNext(d);
            }
        }, cancel);
    }

    private async Task ListenDeviceStatus(CancellationToken token)
    {
        var policy = Policy.Handle<Exception>()
            .WaitAndRetryForeverAsync(_ => TimeSpan.FromSeconds(3),  async (exception, timespan) =>
            {
                await _channel.ShutdownAsync();
                _channel.Dispose();
                _logger.LogError("Disconnected from device status stream: {ExceptionMessage}. Reconnecting...", exception.Message);
                _channel = GetChannelFromAddress();
                _scanArmClient = new ScanArm.ScanArmClient(_channel);
                _scanTableClient = new ScanTable.ScanTableClient(_channel);
                _scanningClient = new Scanning.ScanningClient(_channel);
                _tubeClient = new Tube.TubeClient(_channel);
                _statusClient = new Status.StatusClient(_channel);
                _keypadClient = new Keypad.KeypadClient(_channel);
            });

        await policy.ExecuteAsync(async cancellationToken =>
        {
            var x = _statusClient
                .ListenStatus(new Empty(), cancellationToken: cancellationToken).ResponseStream
                .ReadAllAsync(cancellationToken);
            var isFirst = true;
            await foreach (var ss in x)
            {
                _deviceStatusSub.OnNext(ss);
                if (!isFirst) continue;
                _logger.LogInformation("connected to device");
                isFirst = false;
                // await _statusChannel.Writer.WriteAsync(ss, cancellationToken);
            }
            
        }, token);
    }

    // do auto reconnect
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var rawData = Task.Run(() => ListenRawImageData(stoppingToken), stoppingToken);
        var rowScanResult = Task.Run(() => ListenRowScanFinished(stoppingToken), stoppingToken);
        var scanResult = Task.Run(() => ListenScanResult(stoppingToken), stoppingToken);
        var statusResult = Task.Run(() => ListenDeviceStatus(stoppingToken), stoppingToken);
        var taskArray = new Task[] { rawData, rowScanResult, scanResult, statusResult };
        await Task.WhenAll(taskArray);
    }

    private IObservable<RawImageData> InitImageDataObservable()
    {
        return _imageDataSub.Publish().RefCount();
    }

    private IObservable<RowScanFinished> InitRowScanFinished()
    {
        return _rowScanDoneSub.Publish().RefCount();
    }

    private IObservable<ScanResult> InitScanResult()
    {
        return _scanResultSub.Publish().RefCount();
    }

    private IObservable<DeviceStatus> InitDeviceStatus()
    {
        // return _statusChannel.Reader.ReadAllAsync().ToObservable();
        return _deviceStatusSub.AsObservable().Publish().RefCount();
    }

    private void PanicIfNotOk(CmdResp resp)
    {
        if (resp.Code != 0)
        {
            throw new Exception($"Cmd response not ok, detail: {resp.Desc}");
        }
    }

    public async Task<CmdResp> SetKeypadLock(bool lockKeypad)
    {
        return await _keypadClient.ControlKeypadLockAsync(new LockKeypad
        {
            Lock = lockKeypad
        });
    }

    public async Task<CmdResp> SetLaserPower(bool isOn)
    {
        return await _keypadClient.ControlLaserAsync(new LaserControl
        {
            IsOn = isOn
        });
    }

    public async Task<CmdResp> MoveScanTable(float position)
    {
        return await _scanTableClient.MoveScanTableAsync(new MoveScanTableReq { Position = position });
    }
    
    public async Task<CmdResp> MoveScanTableAndWait(float position)
    {
        return await _scanTableClient.MoveScanTableAndWaitAsync(new MoveScanTableReq{ Position = position });
    }

    public async Task<CmdResp> StopMoveScanTable()
    {
        return await _scanTableClient.StopMoveScanTableAsync(new StopMoveScanTableReq());
    }

    public async Task<CmdResp> ResetScanTable()
    {
        return await _scanTableClient.ResetScanTableAndWaitAsync(new Empty());
    }

    public async Task<CmdResp> MoveScanArm(float position)
    {
        return await _scanArmClient.MoveScanArmAsync(new MoveScanArmReq { Position = position });
    }

    public async Task<CmdResp> MoveScanArmAndWait(float position)
    {
        return await _scanArmClient.MoveScanArmAndWaitAsync(new MoveScanArmReq { Position = position });
    }

    public async Task<CmdResp> StopMoveScanArm()
    {
        return await _scanArmClient.StopMoveScanArmAsync(new StopMoveScanTableReq());
    }

    public async Task<CmdResp> ResetScanArm()
    {
        return await _scanArmClient.ResetScanArmAndWaitAsync(new Empty());
    }

    public async Task<CmdResp> StartScan(StartScanReq req)
    {
        return await _scanningClient.StartScanAsync(req);
    }

    public async Task<CmdResp> PauseScan(PauseScanReq req)
    {
        return await _scanningClient.PauseScanAsync(req);
    }

    public async Task<CmdResp> ResumeScan(ResumeScanReq req)
    {
        return await _scanningClient.ResumeScanAsync(req);
    }

    public async Task<CmdResp> CancelScan(CancelScanReq req)
    {
        return await _scanningClient.CancelScanAsync(req);
    }

    public async Task<CmdResp> StartExposure(StartExposureReq req)
    {
        return await _tubeClient.StartExposureAsync(req);
    }

    public async Task<CmdResp> StopExposure(StopExposureReq req)
    {
        return await _tubeClient.StopExposureAsync(req);
    }

    public async Task<DeviceStatus> GetDeviceStatus(CancellationToken? token)
    {
        var t = token ?? new CancellationToken();
        return await _statusClient.GetStatusAsync(new Empty(), cancellationToken: t);
    }
}