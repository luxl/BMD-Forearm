using System.IO.Ports;
using System.Reactive.Linq;
using System.Reactive.Subjects;
using DataModel;
using LinqToDB;

namespace BMD.Forearm.Led;

public class LedService
{
    private readonly ILogger<LedService> logger;
    private readonly IConfiguration config;
    
    private SerialPort? _serialPort;
    private Usart? _usart;
    private readonly Subject<ushort> lightLevelSubject = new();

    public LedService(ILogger<LedService> logger, IConfiguration config, IServiceProvider serviceProvider)
    {
        this.logger = logger;
        this.config = config;
        
        lightLevelSubject
            .Window(TimeSpan.FromMilliseconds(160))
            .Select(s => s.TakeLast(1))
            .Merge()
            .SelectMany(s => Observable.FromAsync(async cancel =>
            {
                await this.SetLightLevel(s, cancel);
                return s;
            }))
            .SelectMany(v => Observable.FromAsync(async cancel =>
            {
                try
                {
                    using var scope = serviceProvider.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<BmdDb>();
                    await db.GetTable<SystemSchema.LedLightLevel>().Set(s => s.Level, v)
                        .UpdateAsync(cancel);
                }
                catch (Exception e)
                {
                    Console.WriteLine($"update led level to db failed: {e.ToString()}");
                }

            }))
            .Retry()
            .Subscribe(_ => { });
    }


    public async Task Run(CancellationToken token)
    {
        while (!token.IsCancellationRequested)
        {
            if (_serialPort is null)
            {
                await FindLedPort(token);
                if (_usart is null)
                {
                    await Task.Delay(TimeSpan.FromSeconds(1), token);
                    continue;
                }
            }
            await Task.Delay(TimeSpan.FromSeconds(3), token);
        }
        _serialPort?.Close();
    }

    public async Task<DeviceInfo?>  ReadLedDeviceInfo(CancellationToken token)
    {
        try
        {
            return await _usart?.ReadDeviceInfo(token);
        }
        catch (Exception e)
        {
            logger.LogError(e, "read led device info error");
            // 如果读取失败，则重新寻找串口，并返回null
            try
            {
                _serialPort?.Close();
            }
            catch (Exception exception)
            {
                // ignore
            }

            _serialPort = null;
            _usart = null;
            return null;
        }
    }

    public async Task SetLightLevelWithUpdateDb(ushort level, CancellationToken token)
    {
        lightLevelSubject.OnNext(level);
    }

    public async Task SetLightLevel(ushort level, CancellationToken token)
    {
        try
        {
            await _usart?.SetLightLevel(level, token);
        }
        catch (Exception e)
        {
            logger.LogError(e, "set light level error");
            // 如果读取失败，则重新寻找串口，并返回null
            try
            {
                _serialPort?.Close();
            }
            catch (Exception exception)
            {
                // ignore
            }

            _serialPort = null;
            _usart = null;
        }
    }

    private async Task FindLedPort(CancellationToken token)
    {
        try
        {
            var port = config.GetSection("Camera").GetValue<string>("LedPort");
            logger.LogInformation("try connect to port {Port}", port);
            _serialPort = new SerialPort(port, 19200);
            _serialPort.ReadTimeout = 1000;
            _serialPort.WriteTimeout = 1000;
            if (_serialPort.IsOpen)
            {
                _serialPort.Close();
            }
            _usart = new Usart(_serialPort);
            var deviceInfo = await _usart.ReadDeviceInfo(token);
            if (deviceInfo is not null)
            {
                logger.LogInformation("Find led device on port {Port}", port);
                return;
            }
            _serialPort.Close();
            _serialPort = null;
            _usart = null;
        }
        catch (Exception e)
        {
            try
            {
                _serialPort?.Close();
            }
            catch (Exception exception)
            {
                // ignore
            }

            await Task.Delay(TimeSpan.FromSeconds(2));
            _serialPort = null;
            _usart = null;
        }

        await Task.Delay(TimeSpan.FromMilliseconds(100), token);
    }
}
