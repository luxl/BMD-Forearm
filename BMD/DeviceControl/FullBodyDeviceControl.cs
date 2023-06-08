using System.Reactive.Linq;
using BMDControlClient;
using Google.Protobuf.WellKnownTypes;
using Grpc.Core;
using Status = BMDControlClient.Status;

namespace BMD.DeviceControl;


public class FullBodyDeviceControl
{
    private readonly ScanTable.ScanTableClient _scanTableClient;
    private readonly ScanArm.ScanArmClient _scanArmClient;
    private readonly Scanning.ScanningClient _scanningClient;
    private readonly Tube.TubeClient _tubeClient;
    private readonly Status.StatusClient _statusClient;

    public IObservable<RawImageData> ImageDataObservable { get; }
    public IObservable<RowScanFinished> RowScanFinishedObservable { get; }
    public IObservable<ScanResult> ScanResultObservable { get; }

    public FullBodyDeviceControl(Scanning.ScanningClient scanningClient, ScanTable.ScanTableClient scanTableClient, ScanArm.ScanArmClient scanArmClient, Tube.TubeClient tubeClient, Status.StatusClient statusClient)
    {
        _scanningClient = scanningClient;
        _scanTableClient = scanTableClient;
        _scanArmClient = scanArmClient;
        _tubeClient = tubeClient;
        _statusClient = statusClient;
        ImageDataObservable = InitImageDataObservable();
        RowScanFinishedObservable = InitRowScanFinished();
        ScanResultObservable = InitScanResult();
    }

    private IObservable<RawImageData> InitImageDataObservable()
    {
        var x = _scanningClient.ImageData(new Empty()).ResponseStream.ReadAllAsync();
        var t = x.ToObservable()
            .Retry()
            .Publish()
            .RefCount();
        return t;
    }

    private IObservable<RowScanFinished> InitRowScanFinished()
    {
        var x = _scanningClient.RowScanResult(new Empty()).ResponseStream.ReadAllAsync();
        return x.ToObservable().Retry().Publish().RefCount();
    }

    private IObservable<ScanResult> InitScanResult()
    {
        var x = _scanningClient.ScanFinishedMessages(new Empty()).ResponseStream.ReadAllAsync();
        return x.ToObservable().Retry().Publish().RefCount();
    }

    private void PanicIfNotOk(CmdResp resp)
    {
        if (resp.Code != 0)
        {
            throw new Exception($"Cmd response not ok, detail: {resp.Desc}");
        }
    }

    public async Task<CmdResp> MoveScanTable(float position)
    {
        return await _scanTableClient.MoveScanTableAsync(new MoveScanTableReq { Position = position });
    }

    public async Task<CmdResp> StopMoveScanTable()
    {
        return await _scanTableClient.StopMoveScanTableAsync(new StopMoveScanTableReq());
    }

    public async Task<CmdResp> MoveScanArm(float position)
    {
        return await _scanArmClient.MoveScanArmAsync(new MoveScanArmReq { Position = position });
    }

    public async Task<CmdResp> StopMoveScanArm()
    {
        return await _scanArmClient.StopMoveScanArmAsync(new StopMoveScanTableReq());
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

    public async Task<DeviceStatus> GetDeviceStatus()
    {
        return await _statusClient.GetStatusAsync(new Empty());
    }
}