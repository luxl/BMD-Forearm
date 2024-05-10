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
    private readonly ChannelWriter<FullBodyConnState> _channelWriter;
    private readonly ILogger<FullBodyDeviceControl> _logger;
    private readonly IConfiguration _configuration;

    private  ScanTable.ScanTableClient _scanTableClient;
    private  ScanArm.ScanArmClient _scanArmClient;
    private  Scanning.ScanningClient _scanningClient;
    private  Tube.TubeClient _tubeClient;
    private  Status.StatusClient _statusClient;
    private Keypad.KeypadClient _keypadClient;
    private Log.LogClient _logClient;
    private DeviceId.DeviceIdClient _hwIdClient;
    private Power.PowerClient _powerClient;
    private Detector.DetectorClient _detectorClient;
    private GrpcChannel _channel;

    private readonly Subject<RawImageData> _imageDataSub = new();
    private readonly Subject<RowScanFinished> _rowScanDoneSub = new();
    private readonly Subject<ScanResult> _scanResultSub = new();
    private readonly Subject<DeviceStatus> _deviceStatusSub = new();
    private readonly Subject<LogData> _deviceLogSub = new();

    public FullBodyDeviceControl(ILogger<FullBodyDeviceControl> logger, IConfiguration configuration, ChannelWriter<FullBodyConnState> channelWriter)
    {
        _logger = logger;
        _configuration = configuration;
        _channelWriter = channelWriter;
        _channel = GetChannelFromAddress();
        _scanArmClient = new ScanArm.ScanArmClient(_channel);
        _scanTableClient = new ScanTable.ScanTableClient(_channel);
        _scanningClient = new Scanning.ScanningClient(_channel);
        _tubeClient = new Tube.TubeClient(_channel);
        _statusClient = new Status.StatusClient(_channel);
        _keypadClient = new Keypad.KeypadClient(_channel);
        _logClient = new Log.LogClient(_channel);
        _hwIdClient = new DeviceId.DeviceIdClient(_channel);
        _powerClient = new Power.PowerClient(_channel);
        _detectorClient = new Detector.DetectorClient(_channel);
        ImageDataObservable = InitImageDataObservable();
        RowScanFinishedObservable = InitRowScanFinished();
        ScanResultObservable = InitScanResult();
        DeviceStatusObservable = InitDeviceStatus();
        DeviceLogObservable = InitDeviceLog();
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
    public IObservable<LogData> DeviceLogObservable { get; }

    private async Task ListenRawImageData(CancellationToken cancel)
    {
        var policy = Policy.Handle<Exception>()
            .WaitAndRetryForeverAsync(_ => TimeSpan.FromSeconds(5), (exception, timespan) =>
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
            .WaitAndRetryForeverAsync(_ => TimeSpan.FromSeconds(5), (exception, timespan) =>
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
            .WaitAndRetryForeverAsync(_ => TimeSpan.FromSeconds(5), (exception, timespan) =>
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
            .WaitAndRetryForeverAsync(_ => TimeSpan.FromSeconds(5),  async (exception, timespan) =>
            {
                await _channelWriter.WriteAsync(FullBodyConnState.Disconnected, token);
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
                _logClient = new Log.LogClient(_channel);
                _hwIdClient = new DeviceId.DeviceIdClient(_channel);
                _powerClient = new Power.PowerClient(_channel);
            });

        await policy.ExecuteAsync(async cancellationToken =>
        {
            // turn on device if reconnected
            // await Task.Delay(TimeSpan.FromMilliseconds(200), cancellationToken);
            // await TurnOnDeviceIfNeeded(token);
            var x = _statusClient
                .ListenStatus(new Empty(), cancellationToken: cancellationToken).ResponseStream
                .ReadAllAsync(cancellationToken);
            var isFirst = true;
            await foreach (var ss in x)
            {
                _deviceStatusSub.OnNext(ss);
                if (!isFirst) continue;
                await _channelWriter.WriteAsync(FullBodyConnState.Connected, cancellationToken);
                _logger.LogInformation("connected to device");
                isFirst = false;
                // await _statusChannel.Writer.WriteAsync(ss, cancellationToken);
            }
            
        }, token);
    }

    private async Task ListenDeviceLog(CancellationToken token)
    {
        var policy = Policy.Handle<Exception>()
            .WaitAndRetryForeverAsync(_ => TimeSpan.FromSeconds(5), (exception, timespan) =>
            {
                // _logger.LogError("Disconnected from scan result stream. Reconnecting...");
            });
        
        await policy.ExecuteAsync(async cancellationToken =>
        {
            var x = _logClient.ListenLogData(new Empty(), cancellationToken:token).ResponseStream.ReadAllAsync(cancellationToken);

            await foreach (var d in x)
            {
                _deviceLogSub.OnNext(d);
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
        var logResult = Task.Run(() => ListenDeviceLog(stoppingToken), stoppingToken);
        var taskArray = new Task[] { rawData, rowScanResult, scanResult, statusResult, logResult };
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

    private IObservable<LogData> InitDeviceLog()
    {
        return _deviceLogSub.AsObservable().Publish().RefCount();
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

    public async Task<DevId> GetLinuxId(CancellationToken? token)
    {
        var t = token ?? new CancellationToken();
        return await _hwIdClient.GetMainControlDevIdAsync(new Empty(), cancellationToken: t);
    }

    public async Task<DevId> GetFpgaId(CancellationToken? token)
    {
        var t = token ?? new CancellationToken();
        return await _hwIdClient.GetFpgaDevIdAsync(new Empty(), cancellationToken: t);
    }
    
    public async Task<CmdResp> SetDetectorHighVoltage(DetectorHighVoltage req)
    {
        return await _detectorClient.SetDetectorHighVoltageAsync(req);
    }
    
    public async Task<CmdResp> ResetDetector()
    {
        return await _detectorClient.ResetDetectorAsync(new Empty());
    }
    
    public async Task<CmdResp> SetTubePower(PowerControl req)
    {
        return await _powerClient.SetTubePowerAsync(req);
    }
    
    public async Task<CmdResp> SetMotorPower(PowerControl req)
    {
        return await _powerClient.SetMotorPowerAsync(req);
    }
    
    public async Task ShutdownDevice(CancellationToken cancellationToken)
    {
        await ResetDetector();
        // 球管电源的关闭需要先释放电压
        await _tubeClient.StopExposureAsync(new StopExposureReq(), cancellationToken: cancellationToken);
        await Task.Delay(TimeSpan.FromSeconds(2), cancellationToken);
        await SetTubePower(new PowerControl { IsOn = false });
        await SetMotorPower(new PowerControl { IsOn = false });
    }
    
    public async Task<DevicePowerState> GetDevicePowerState(CancellationToken cancellationToken)
    {
        return await _powerClient.GetDevicePowerStateAsync(new Empty(), cancellationToken: cancellationToken);
    }
    
    public async Task TurnOnDeviceIfNeeded(CancellationToken cancellationToken)
    {
        Console.WriteLine("device power turned on");
        var state = await GetDevicePowerState(cancellationToken);
        if (!state.IsTubeOn)
        {
            await SetTubePower(new PowerControl { IsOn = true });
        }
        if (!state.IsXMotorOn || ! state.IsYMotorOn)
        {
            await SetMotorPower(new PowerControl { IsOn = true });
        }
    }
}