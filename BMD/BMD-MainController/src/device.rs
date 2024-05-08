use crate::controller::bmd_control::{CmdResp, DetectorBinEnable, DetectorBinValue, DetectorParam, DetectorState, DevicePowerState, DeviceStatus, StartScanReq};
use crate::hw_comm::bmd_frames::RpConnError;
use async_trait::async_trait;
use bytes::Bytes;
use tokio::sync::oneshot;

pub mod bmd_device;
pub mod mock_device;

pub type RespSender = oneshot::Sender<CmdResp>;

#[derive(Debug)]
pub enum HwIdType {
    Fpga,
    Linux,
}

#[derive(Debug)]
pub enum DeviceComponent {
    Motor,
    Tube,
    Detector,
    Laser,
    Keypad,
}

#[derive(Debug)]
pub enum GrpcRequest {
    TableReset {
        is_block: bool,
        resp_tx: RespSender,
    },
    TableMove {
        position: f64,
        speed: f64,
        is_block: bool,
        resp_tx: RespSender,
    },
    TableStop {
        resp_tx: RespSender,
    },
    ArmReset {
        is_block: bool,
        resp_tx: RespSender,
    },
    ArmMove {
        position: f64,
        speed: f64,
        is_block: bool,
        resp_tx: RespSender,
    },
    ArmStop {
        resp_tx: RespSender,
    },
    TubeStartExp {
        voltage: f64,
        current: f64,
        resp_tx: RespSender,
    },
    TubeStopExp {
        resp_tx: RespSender,
    },
    BeamOpen {
        resp_tx: RespSender,
    },
    BeamClose {
        resp_tx: RespSender,
    },
    StartScan {
        req: StartScanReq,
        resp_tx: RespSender,
    },
    PauseScan {
        resp_tx: RespSender,
    },
    ResumeScan {
        resp_tx: RespSender,
    },
    StopScan {
        resp_tx: RespSender,
    },
    GetStatus {
        resp_tx: oneshot::Sender<DeviceStatus>,
    },
    DetectorGetState {
        resp_tx: oneshot::Sender<DetectorState>,
    },
    DetectorSetParam {
        sum_time: f64,
        dead_time: f64,
        high_voltage: f64,
        resp_tx: RespSender,
    },
    DetectorGetParam {
        resp_tx: oneshot::Sender<DetectorParam>,
    },
    DetectorStart {
        count: i32,
        resp_tx: RespSender,
    },
    DetectorStop {
        resp_tx: RespSender,
    },
    DetectorSetBinEnable {
        config: DetectorBinEnable,
        resp_tx: RespSender,
    },
    DetectorSetBinValue {
        value: DetectorBinValue,
        resp_tx: RespSender,
    },
    DetectorSetHighVoltage {
        voltage: f64,
        resp_tx: RespSender,
    },
    DetectorReset {
        resp_tx: RespSender,
    },
    KeypadLock {
        lock: bool,
        resp_tx: RespSender,
    },
    LaserPower {
        on: bool,
        resp_tx: RespSender,
    },
    LogControl {
        level: String,
        resp_tx: RespSender,
    },
    FirmwareVersion {
        resp_tx: oneshot::Sender<Result<Bytes, RpConnError>>,
    },
    HwId {
        id_type: HwIdType,
        resp_tx: oneshot::Sender<Result<Bytes, RpConnError>>,
    },
    PowerState {
        resp_tx: oneshot::Sender<DevicePowerState>,
    },
    PowerControl {
        component: DeviceComponent,
        is_on: bool,
        resp_tx: RespSender,
    },
}
