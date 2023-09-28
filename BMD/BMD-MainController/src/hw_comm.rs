use crate::controller::bmd_control::{CancelScanReq, PauseScanReq, RawImageData, StartScanReq};
use async_trait::async_trait;
use futures_core::stream::Stream;
use futures_util::pin_mut;
use std::pin::Pin;
use tokio::sync::mpsc::Sender;

pub mod bmd_frames;
pub mod rpmsg_comm;

pub const TUBE_PING: u32 = 0x0200;
pub const TUBE_STATE: u32 = 0x0201;
pub const TUBE_PARAM: u32 = 0x0202;
pub const TUBE_VOL_CURRENT: u32 = 0x0203;
pub const TUBE_ON_OFF: u32 = 0x0204;
pub const TUBE_LAST_ERROR: u32 = 0x0205;
pub const TUBE_EVENT_CONNECTED: u32 = 0x0210;
pub const TUBE_EVENT_UNABLE_CONNECT: u32 = 0x0220;
pub const TUBE_EVENT_LOST_CONNECT: u32 = 0x0221;
pub const TUBE_EVENT_SET_ERROR: u32 = 0x0222;
pub const TUBE_EVENT_ERROR: u32 = 0x0223;
pub const DTR_PING: u32 = 0x0300;
pub const DTR_STATE: u32 = 0x0301;
pub const DTR_PARAM: u32 = 0x0302;
pub const DTR_SUM_TIME: u32 = 0x0303;
pub const DTR_DEAD_TIME: u32 = 0x0304;
pub const DTR_HIGH_VOL: u32 = 0x0305;
pub const DTR_START: u32 = 0x0306;
pub const DTR_BIN_ENABLE: u32 = 0x0307;
pub const DTR_STOP: u32 = 0x030A;
pub const DTR_BIN_VALUE: u32 = 0x030B;
pub const DTR_RESET: u32 = 0x030C;
pub const DTR_DATA_0: u32 = 0x0340;
pub const DTR_DATA_1: u32 = 0x0341;
pub const DTR_DATA_2: u32 = 0x0342;
pub const DTR_DATA_3: u32 = 0x0343;
pub const DTR_DATA_4: u32 = 0x0344;
pub const DTR_DATA_5: u32 = 0x0345;
pub const DTR_EVENT_CONNECTED: u32 = 0x0320;
pub const DTR_EVENT_SCAN_DONE: u32 = 0x0321;
pub const DTR_EVENT_SCAN_ABORTED: u32 = 0x0322;
pub const DTR_ERR_UNABLE_CONNECT: u32 = 0x0330;
pub const DTR_ERR_CONN_LOST: u32 = 0x0331;
pub const DTR_ERR_LVDS: u32 = 0x0332;
pub const DTR_ERR: u32 = 0x0333;
pub const MOTOR_PING: u32 = 0x400;
pub const MOTOR_STATE: u32 = 0x401;
pub const MOTOR_SET_POS_SPEED: u32 = 0x402;
pub const MOTOR_AUTO_RESET: u32 = 0x403;
pub const MOTOR_RELEASE: u32 = 0x404;
pub const MOTOR_EVENT_TARGET_REACHED: u32 = 0x410;
pub const MOTOR_EVENT_SPEED_REACHED: u32 = 0x411;
pub const MOTOR_EVENT_UNREACHABLE: u32 = 0x412;
pub const MOTOR_EVENT_TORQUE_TOO_HIGH: u32 = 0x413;
pub const MOTOR_EVENT_RESET_DONE: u32 = 0x414;
pub const MOTOR_EVENT_CONNECTED: u32 = 0x416;
pub const MOTOR_DISCONNECTED: u32 = 0x421;
pub const MOTOR_FAULT: u32 = 0x422;
pub const MOTOR_XY_GAP: u32 = 0x100;
pub const POWER_PING: u32 = 0x600;
pub const POWER_STATE: u32 = 0x601;
pub const POWER_TUBE: u32 = 0x603;
pub const POWER_MOTOR: u32 = 0x604;
pub const POWER_DETECTOR: u32 = 0x605;
pub const POWER_EVENT_EMERGENCY_STOP: u32 = 0x612;
pub const POWER_EVENT_EMERGENCY_STOP_CANCEL: u32 = 0x613;

pub type ReturnCode = i32;

#[async_trait]
pub trait ScanTableControl {
    async fn move_to(&mut self, position: f32) -> ReturnCode;
    async fn stop(&mut self) -> ReturnCode;
}

#[async_trait]
pub trait ScanArmControl {
    async fn move_to(&mut self, position: f32) -> ReturnCode;
    async fn stop(&mut self) -> ReturnCode;
}

#[async_trait]
pub trait TubeControl {
    async fn exposure(&mut self, voltage: f32, current: f32) -> ReturnCode;
    async fn stop_exp(&mut self) -> ReturnCode;
}

#[async_trait]
pub trait BeamControl {
    async fn open_beam(&mut self) -> ReturnCode;
    async fn close_beam(&mut self) -> ReturnCode;
}

#[async_trait]
pub trait DetectorControl {
    async fn set_bin_threshold(&mut self, index: u8, threshold: u16) -> ReturnCode;
    async fn set_bin_enable(&mut self, index: u8, enabled: bool) -> ReturnCode;
}

pub struct RowScanParam {
    pub scan_width: f32,
    pub tube_voltage: f32,
    pub tube_current: f32,
}

#[async_trait]
pub trait RowScanControl {
    async fn start_row_scan(&mut self, scan: RowScanParam) -> ReturnCode;
    async fn pause_row_scan(&mut self) -> ReturnCode;
    async fn resume_row_scan(&mut self) -> ReturnCode;
    async fn cancel_row_scan(&mut self) -> ReturnCode;
    async fn image_data(&self) -> Pin<Box<dyn Stream<Item = RawImageData>>>;
    async fn row_scan_finished(&self) -> ReturnCode;
}
