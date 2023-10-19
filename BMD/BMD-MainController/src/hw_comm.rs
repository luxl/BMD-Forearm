use crate::controller::bmd_control::{CancelScanReq, PauseScanReq, RawImageData, StartScanReq};
use crate::hw_comm::bmd_frames::motor::MotorState;
use crate::hw_comm::bmd_frames::{detector, motor, power, tube, HwResp, RpConnError};
use async_trait::async_trait;
use futures_core::stream::Stream;
use futures_util::pin_mut;
use nix::libc::dirent;
use std::pin::Pin;
use tokio::sync::mpsc::Sender;

pub mod bmd_frames;
pub mod rpmsg_comm;

pub type CmdId = u32;

pub const TUBE_PING: CmdId = 0x0200;
pub const TUBE_STATE: CmdId = 0x0201;
pub const TUBE_PARAM: CmdId = 0x0202;
pub const TUBE_VOL_CURRENT: CmdId = 0x0203;
pub const TUBE_ON_OFF: CmdId = 0x0204;
pub const TUBE_LAST_ERROR: CmdId = 0x0205;
pub const TUBE_EVENT_CONNECTED: CmdId = 0x0210;
pub const TUBE_EVENT_UNABLE_CONNECT: CmdId = 0x0220;
pub const TUBE_EVENT_LOST_CONNECT: CmdId = 0x0221;
pub const TUBE_EVENT_SET_ERROR: CmdId = 0x0222;
pub const TUBE_EVENT_ERROR: CmdId = 0x0223;
pub const DTR_PING: CmdId = 0x0300;
pub const DTR_STATE: CmdId = 0x0301;
pub const DTR_PARAM: CmdId = 0x0302;
pub const DTR_SUM_TIME: CmdId = 0x0303;
pub const DTR_DEAD_TIME: CmdId = 0x0304;
pub const DTR_HIGH_VOL: CmdId = 0x0305;
pub const DTR_START: CmdId = 0x0306;
pub const DTR_BIN_ENABLE: CmdId = 0x0307;
pub const DTR_STOP: CmdId = 0x030A;
pub const DTR_BIN_VALUE: CmdId = 0x030B;
pub const DTR_RESET: CmdId = 0x030C;
pub const DTR_DATA_0: CmdId = 0x0340;
pub const DTR_DATA_1: CmdId = 0x0341;
pub const DTR_DATA_2: CmdId = 0x0342;
pub const DTR_DATA_3: CmdId = 0x0343;
pub const DTR_DATA_4: CmdId = 0x0344;
pub const DTR_DATA_5: CmdId = 0x0345;
pub const DTR_EVENT_CONNECTED: CmdId = 0x0320;
pub const DTR_EVENT_SCAN_DONE: CmdId = 0x0321;
pub const DTR_EVENT_SCAN_ABORTED: CmdId = 0x0322;
pub const DTR_ERR_UNABLE_CONNECT: CmdId = 0x0330;
pub const DTR_ERR_CONN_LOST: CmdId = 0x0331;
pub const DTR_ERR_LVDS: CmdId = 0x0332;
pub const DTR_ERR: CmdId = 0x0333;
pub const MOTOR_PING: CmdId = 0x400;
pub const MOTOR_STATE: CmdId = 0x401;
pub const MOTOR_SET_POS_SPEED: CmdId = 0x402;
pub const MOTOR_AUTO_RESET: CmdId = 0x403;
pub const MOTOR_RELEASE: CmdId = 0x404;
pub const MOTOR_EVENT_TARGET_REACHED: CmdId = 0x410;
pub const MOTOR_EVENT_SPEED_REACHED: CmdId = 0x411;
pub const MOTOR_EVENT_UNREACHABLE: CmdId = 0x412;
pub const MOTOR_EVENT_TORQUE_TOO_HIGH: CmdId = 0x413;
pub const MOTOR_EVENT_RESET_DONE: CmdId = 0x414;
pub const MOTOR_EVENT_CONNECTED: CmdId = 0x416;
pub const MOTOR_DISCONNECTED: CmdId = 0x421;
pub const MOTOR_FAULT: CmdId = 0x422;
/// 电机XY方向命令的差值，只用于计算命令号，不是真正的命令
pub const MOTOR_XY_GAP: CmdId = 0x100;
pub const POWER_PING: CmdId = 0x600;
pub const POWER_STATE: CmdId = 0x601;
pub const POWER_TUBE: CmdId = 0x603;
pub const POWER_MOTOR: CmdId = 0x604;
pub const POWER_LASER: CmdId = 0x605;
pub const POWER_EVENT_EMERGENCY_STOP: CmdId = 0x612;
pub const POWER_EVENT_EMERGENCY_STOP_CANCEL: CmdId = 0x613;
pub const KEY_LOCK_UNLOCK: CmdId = 0x609;

pub const COMMAND_ARR: &[CmdId] = &[
    TUBE_PING,
    TUBE_STATE,
    TUBE_PARAM,
    TUBE_VOL_CURRENT,
    TUBE_ON_OFF,
    TUBE_LAST_ERROR,
    DTR_PING,
    DTR_STATE,
    DTR_PARAM,
    DTR_SUM_TIME,
    DTR_DEAD_TIME,
    DTR_HIGH_VOL,
    DTR_START,
    DTR_BIN_ENABLE,
    DTR_STOP,
    DTR_BIN_VALUE,
    DTR_RESET,
    MOTOR_PING,
    MOTOR_STATE,
    MOTOR_SET_POS_SPEED,
    MOTOR_AUTO_RESET,
    MOTOR_RELEASE,
    POWER_PING,
    POWER_STATE,
    POWER_TUBE,
    POWER_MOTOR,
    POWER_LASER,
];

pub const MOTOR_EVENT: &[CmdId] = &[MOTOR_EVENT_TARGET_REACHED];

pub const EVENT_ARR: &[CmdId] = &[
    TUBE_EVENT_CONNECTED,
    TUBE_EVENT_UNABLE_CONNECT,
    TUBE_EVENT_LOST_CONNECT,
    TUBE_EVENT_SET_ERROR,
    TUBE_EVENT_ERROR,
    DTR_EVENT_CONNECTED,
    DTR_EVENT_SCAN_DONE,
    DTR_EVENT_SCAN_ABORTED,
    DTR_ERR_UNABLE_CONNECT,
    DTR_ERR_CONN_LOST,
    DTR_ERR_LVDS,
    DTR_ERR,
    MOTOR_EVENT_TARGET_REACHED,
    MOTOR_EVENT_SPEED_REACHED,
    MOTOR_EVENT_UNREACHABLE,
    MOTOR_EVENT_TORQUE_TOO_HIGH,
    MOTOR_EVENT_RESET_DONE,
    MOTOR_EVENT_CONNECTED,
    MOTOR_DISCONNECTED,
    MOTOR_FAULT,
    POWER_EVENT_EMERGENCY_STOP,
    POWER_EVENT_EMERGENCY_STOP_CANCEL,
];

pub const DATA_ARR: &[CmdId] = &[
    DTR_DATA_0, DTR_DATA_1, DTR_DATA_2, DTR_DATA_3, DTR_DATA_4, DTR_DATA_5,
];

pub enum CmdIdType {
    Command,
    Event,
    Data,
}

impl From<CmdId> for CmdIdType {
    fn from(value: CmdId) -> Self {
        if COMMAND_ARR.contains(&value) {
            return CmdIdType::Command;
        }

        if EVENT_ARR.contains(&value) {
            return CmdIdType::Event;
        }

        CmdIdType::Data
    }
}

#[async_trait]
pub trait TubeRawInstructions {
    async fn ping_tube(&self) -> anyhow::Result<tube::Pong>;
    async fn get_tube_state(&self) -> anyhow::Result<tube::TubeState>;
    async fn get_tube_param(&self) -> anyhow::Result<tube::TubeParam>;
    async fn set_tube_voltage_current(&self, voltage: f32, current: f32) -> anyhow::Result<()>;
    async fn set_x_ray_on_off(&self, is_on: bool) -> anyhow::Result<()>;
}

#[async_trait]
pub trait TubeEvents {
    async fn tube_connected(&self) -> Box<dyn Stream<Item = ()>>;
}

#[async_trait]
pub trait DetectorRawInstructions {
    async fn ping_detector(&self) -> anyhow::Result<detector::Pong>;
    async fn get_detector_state(&self) -> anyhow::Result<detector::DetectorState>;
    async fn get_detector_param(&self) -> anyhow::Result<detector::DetectorParam>;
    async fn set_detector_sum_time(&self, sum_time_us: f32) -> anyhow::Result<()>;
    async fn set_detector_dead_time(&self, dead_time_us: f32) -> anyhow::Result<()>;
    async fn set_detector_high_voltage(&self, high_voltage: f32) -> anyhow::Result<()>;
    async fn set_detector_start(&self, count: u32) -> anyhow::Result<()>;
    async fn set_detector_enabled_bins(
        &self,
        bin_config: detector::SetEnabledBins,
    ) -> anyhow::Result<()>;
    async fn set_detector_bin_value(&self, id: u32, value: u32) -> anyhow::Result<()>;
    async fn stop_acquisition(&self) -> anyhow::Result<()>;
    async fn reset_detector(&self) -> anyhow::Result<()>;
}

#[async_trait]
pub trait MotorRawInstructions {
    async fn ping_motor(&self, direction: motor::Direction) -> Result<(), RpConnError>;
    async fn get_motor_state(&self, direction: motor::Direction)
        -> Result<MotorState, RpConnError>;
    async fn set_motor_position(
        &self,
        position: f32,
        direction: motor::Direction,
    ) -> Result<(), RpConnError>;
    async fn set_motor_speed(
        &self,
        speed: f32,
        direction: motor::Direction,
    ) -> Result<(), RpConnError>;
    async fn motor_auto_reset(&self, direction: motor::Direction) -> Result<(), RpConnError>;
    async fn release_motor(&self, direction: motor::Direction) -> Result<(), RpConnError>;
}

#[async_trait]
pub trait PowerRawInstructions {
    async fn ping_power(&self) -> anyhow::Result<power::Pong>;
    async fn get_power_state(&self) -> anyhow::Result<power::PowerState>;
    async fn set_tube_power(&self, is_on: bool) -> anyhow::Result<()>;
    async fn set_motor_power(&self, is_on: bool) -> anyhow::Result<()>;
    async fn set_laser_power(&self, is_on: bool) -> anyhow::Result<()>;
}

#[async_trait]
pub trait KeypadRawInstructions {
    async fn set_keypad_lock_unlock(&self, is_lock: bool) -> anyhow::Result<()>;
}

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
