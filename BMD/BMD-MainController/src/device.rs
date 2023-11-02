use crate::controller::bmd_control::{CmdResp, DeviceStatus};
use async_trait::async_trait;
use tokio::sync::oneshot;

pub mod bmd_device;
pub mod mock_device;

pub type RespSender = oneshot::Sender<CmdResp>;

#[derive(Debug)]
pub enum GrpcRequest {
    TableMove {
        position: f64,
        speed: f64,
        resp_tx: RespSender,
    },
    TableStop {
        resp_tx: RespSender,
    },
    ArmMove {
        position: f64,
        speed: f64,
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
        width: f64,
        length: f64,
        voltage: f64,
        current: f64,
        speed: f64,
        row_gap: f64,
        scan_id: String,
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
}
