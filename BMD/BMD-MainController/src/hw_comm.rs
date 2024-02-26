use crate::controller::bmd_control::{
    CancelScanReq, FirmwareVersion, PauseScanReq, RawImageData, StartScanReq,
};
use crate::hw_comm::bmd_frames::{detector, motor, pc, power, tube, HwResp, ReqCmd, RpConnError};
use async_trait::async_trait;
// use futures_core::stream::Stream;
use crate::hw_comm::bmd_frames::motor::StableSpeedParam;
use futures_core::Stream;
use nix::libc::dirent;
use std::pin::Pin;
use tokio::sync::broadcast;
use tokio_stream::wrappers::errors::BroadcastStreamRecvError;
use tokio_stream::wrappers::{BroadcastStream, ReceiverStream};

pub mod bmd_frames;
pub mod rpmsg_comm;

pub const SCALE_RATIO: f64 = 870.0 / 250.0;
pub const DETECTOR_LENGTH: f64 = 8.5;
pub const DETECTOR_WIDTH: f64 = 4.6;

pub type CmdId = u32;

pub const PC_CONN_LOST: CmdId = 0x99999999;

pub const TUBE_PING: CmdId = 0x0200;
pub const TUBE_STATE: CmdId = 0x0201;
pub const TUBE_PARAM: CmdId = 0x0202;
pub const TUBE_VOL_CURRENT: CmdId = 0x0203;
pub const TUBE_ON_OFF: CmdId = 0x0204;
pub const TUBE_LAST_ERROR: CmdId = 0x0205;
pub const TUBE_EVENT_CONNECTED: CmdId = 0x0210;
pub const TUBE_EVENT_UNABLE_CONNECT: CmdId = 0x0220;
pub const TUBE_EVENT_LOST_CONNECT: CmdId = 0x0221;
/// 球管工作时的运行时错误事件
pub const TUBE_EVENT_RUNNING_ERROR: CmdId = 0x0222;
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
pub const MOTOR_EVENT_STABLE_MOVE_DONE: CmdId = 0x417;
pub const MOTOR_EVENT_DISCONNECTED: CmdId = 0x421;
pub const MOTOR_EVENT_FAULT: CmdId = 0x422;
/// 电机XY方向命令的差值，只用于计算命令号，不是真正的命令
pub const MOTOR_XY_GAP: CmdId = 0x100;
pub const POWER_PING: CmdId = 0x600;
pub const POWER_STATE: CmdId = 0x601;
pub const POWER_TUBE: CmdId = 0x603;
pub const POWER_MOTOR: CmdId = 0x604;
pub const POWER_LASER: CmdId = 0x605;
pub const POWER_EVENT_EMERGENCY_STOP: CmdId = 0x612;
pub const POWER_EVENT_EMERGENCY_STOP_CANCEL: CmdId = 0x613;
pub const POWER_EVENT_LASER_STATE: CmdId = 0x614;
pub const KEY_LOCK_UNLOCK: CmdId = 0x609;

// debug ID
pub const LOG_GET_VERSION: CmdId = 0x01;
pub const LOG_SET_LEVEL: CmdId = 0x02;
pub const EVENT_LOG: CmdId = 0x10;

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
    MOTOR_PING + MOTOR_XY_GAP,
    MOTOR_STATE + MOTOR_XY_GAP,
    MOTOR_SET_POS_SPEED + MOTOR_XY_GAP,
    MOTOR_AUTO_RESET + MOTOR_XY_GAP,
    MOTOR_RELEASE + MOTOR_XY_GAP,
    POWER_PING,
    POWER_STATE,
    POWER_TUBE,
    POWER_MOTOR,
    POWER_LASER,
    KEY_LOCK_UNLOCK,
    LOG_GET_VERSION,
    LOG_SET_LEVEL,
];

pub const MOTOR_EVENT: &[CmdId] = &[MOTOR_EVENT_TARGET_REACHED];

pub const EVENT_ARR: &[CmdId] = &[
    TUBE_EVENT_CONNECTED,
    TUBE_EVENT_UNABLE_CONNECT,
    TUBE_EVENT_LOST_CONNECT,
    TUBE_EVENT_RUNNING_ERROR,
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
    MOTOR_EVENT_DISCONNECTED,
    MOTOR_EVENT_FAULT,
    POWER_EVENT_EMERGENCY_STOP,
    POWER_EVENT_EMERGENCY_STOP_CANCEL,
    PC_CONN_LOST,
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

        if DATA_ARR.contains(&value) {
            return CmdIdType::Data;
        }

        CmdIdType::Event
    }
}

#[async_trait]
pub trait SendAndWaitResp {
    async fn send_wait_resp_with_timeout<T, V>(
        &self,
        cmd: T,
        err_msg: String,
    ) -> Result<V, RpConnError>
    where
        T: Send + Into<ReqCmd>,
        V: TryFrom<HwResp, Error = RpConnError>;
}

pub trait PcConnLostEvents {
    fn pc_conn_lost_events(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = pc::PcConnLostEvent> + Send + 'static>>;
}

#[async_trait]
pub trait TubeRawInstructions {
    async fn ping_tube(&self) -> Result<tube::Pong, RpConnError>;
    async fn get_tube_state(&self) -> Result<tube::TubeState, RpConnError>;
    async fn get_tube_param(&self) -> Result<tube::TubeParam, RpConnError>;
    async fn set_tube_voltage_current(&self, voltage: f64, current: f64)
        -> Result<(), RpConnError>;
    async fn set_x_ray_on_off(&self, is_on: bool) -> Result<(), RpConnError>;
}

pub trait TubeEvents {
    fn tube_connected_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = tube::EventTubeConnected> + Send + 'static>>;
    fn tube_disconnected_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = tube::EventConnLost> + Send + 'static>>;
    fn tube_unable_connect_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = tube::EventUnableConnect> + Send + 'static>>;
    fn tube_runtime_error_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = tube::EventRuntimeError> + Send + 'static>>;
    fn tube_fatal_error_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = tube::EventTubeErr> + Send + 'static>>;
}

#[async_trait]
pub trait DetectorRawInstructions {
    async fn ping_detector(&self) -> Result<detector::Pong, RpConnError>;
    async fn get_detector_state(&self) -> Result<detector::DetectorState, RpConnError>;
    async fn get_detector_param(&self) -> Result<detector::DetectorParam, RpConnError>;
    async fn set_detector_sum_time(&self, sum_time_us: f64) -> Result<(), RpConnError>;
    async fn set_detector_dead_time(&self, dead_time_us: f64) -> Result<(), RpConnError>;
    async fn set_detector_high_voltage(&self, high_voltage: f64) -> Result<(), RpConnError>;
    async fn set_detector_start(&self, count: u32) -> Result<(), RpConnError>;
    async fn set_detector_enabled_bins(
        &self,
        bin_config: detector::SetEnabledBins,
    ) -> Result<(), RpConnError>;
    async fn set_detector_bin_value(&self, id: u32, value: u32) -> Result<(), RpConnError>;
    async fn stop_acquisition(&self) -> Result<(), RpConnError>;
    async fn reset_detector(&self) -> Result<(), RpConnError>;
}

pub trait DetectorEvents {
    fn detector_connected_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = detector::EventConnected> + Send + 'static>>;
    fn detector_disconnected_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = detector::ErrConnLost> + Send + 'static>>;
    fn detector_acquisition_done(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = detector::EventScanDone> + Send + 'static>>;
    fn detector_acquisition_aborted(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = detector::EventScanAborted> + Send + 'static>>;
}

#[async_trait]
pub trait MotorRawInstructions {
    async fn ping_motor(&self, direction: motor::Direction) -> Result<(), RpConnError>;
    async fn get_motor_state(
        &self,
        direction: motor::Direction,
    ) -> Result<motor::MotorState, RpConnError>;
    async fn get_motor_pos_speed(
        &self,
        direction: motor::Direction,
    ) -> Result<(f64, f64), RpConnError>;
    async fn set_motor_position(
        &self,
        position: f64,
        direction: motor::Direction,
    ) -> Result<(), RpConnError>;
    async fn set_motor_speed(
        &self,
        speed: f64,
        direction: motor::Direction,
        stable_speed_param: Option<StableSpeedParam>,
    ) -> Result<(), RpConnError>;
    async fn motor_auto_reset(&self, direction: motor::Direction) -> Result<(), RpConnError>;
    async fn release_motor(&self, direction: motor::Direction) -> Result<(), RpConnError>;
}

#[async_trait]
pub trait MotorEvents {
    fn get_x_position_reached_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventXPositionReached> + Send + 'static>>;
    fn get_y_position_reached_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventYPositionReached> + Send + 'static>>;
    fn get_x_stable_speed_move_done_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventXStableSpeedMoveDone> + Send + 'static>>;
    fn get_y_stable_speed_move_done_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventYStableSpeedMoveDone> + Send + 'static>>;
    fn get_x_position_unreachable_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventXPositionUnreachable> + Send + 'static>>;
    fn get_y_position_unreachable_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventYPositionUnreachable> + Send + 'static>>;
    // fn get_x_torque_too_high_event(
    //     &self,
    // ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventXTorqueTooHigh> + Send + 'static>>;
    // fn get_y_torque_too_high_event(
    //     &self,
    // ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventYTorqueTooHigh> + Send + 'static>>;
    fn get_x_reset_done_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventXResetDone> + Send + 'static>>;
    fn get_y_reset_done_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventYResetDone> + Send + 'static>>;
    fn get_x_connected_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventXConnected> + Send + 'static>>;
    fn get_y_connected_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventYConnected> + Send + 'static>>;
    fn get_x_disconnect_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventXDisconnect> + Send + 'static>>;
    fn get_y_disconnect_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventYDisconnect> + Send + 'static>>;
    fn get_x_fault_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventXFault> + Send + 'static>>;
    fn get_y_fault_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventYFault> + Send + 'static>>;
}

#[async_trait]
pub trait PowerRawInstructions {
    async fn ping_power(&self) -> Result<power::Pong, RpConnError>;
    async fn get_power_state(&self) -> Result<power::PowerState, RpConnError>;
    async fn set_tube_power(&self, is_on: bool) -> Result<(), RpConnError>;
    async fn set_motor_power(&self, is_on: bool) -> Result<(), RpConnError>;
    async fn set_laser_power(&self, is_on: bool) -> Result<(), RpConnError>;
}

pub trait PowerEvents {
    fn emergency_stop_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = power::EventEmergencyStop> + Send + 'static>>;
    fn emergency_stop_removed_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = power::EventEmergencyStopCancel> + Send + 'static>>;
    fn laser_state_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = power::EventLaserState> + Send + 'static>>;
}

#[async_trait]
pub trait KeypadRawInstructions {
    async fn set_keypad_lock_unlock(&self, is_lock: bool) -> Result<(), RpConnError>;
}

#[async_trait]
pub trait LogInstructions {
    async fn get_firmware_version(&self) -> Result<FirmwareVersion, RpConnError>;
    async fn set_log_level(&self, level: i32) -> Result<(), RpConnError>;
}

#[async_trait]
pub trait AdvancedMotorOperations {
    async fn reset_x_motor_and_wait(
        &self,
        event: broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError>;
    async fn reset_y_motor_and_wait(
        &self,
        event: broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError>;
    async fn move_x_motor_and_wait(
        &self,
        pos: f64,
        speed: f64,
        event: broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError>;
    async fn move_y_motor_and_wait(
        &self,
        pos: f64,
        speed: f64,
        event: broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError>;

    async fn stable_speed_move_x_motor_and_wait(
        &self,
        pos: f64,
        speed: f64,
        event: broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError>;

    async fn stable_speed_move_y_motor_and_wait(
        &self,
        pos: f64,
        speed: f64,
        event: broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError>;
}

#[async_trait]
pub trait AdvancedTubeOperations {
    /// wait tube voltage and current reach the target value
    async fn wait_tube_stable(
        &self,
        target_voltage: f64,
        target_current: f64,
    ) -> Result<(), RpConnError>;

    async fn x_ray_on_and_wait_stable(
        &self,
        target_voltage: f64,
        target_current: f64,
    ) -> Result<(), RpConnError>;
}

#[async_trait]
pub trait AdvancedDetectorOperations {
    async fn prepare_detector(
        &self,
        sum_time: f64,
        dead_time: f64,
        high_voltage: f64,
        bin_values: Vec<detector::SetBinValue>,
    ) -> Result<(), RpConnError>;
}

pub type ReturnCode = i32;

#[async_trait]
pub trait ScanTableControl {
    async fn move_to(&mut self, position: f64) -> ReturnCode;
    async fn stop(&mut self) -> ReturnCode;
}

#[async_trait]
pub trait ScanArmControl {
    async fn move_to(&mut self, position: f64) -> ReturnCode;
    async fn stop(&mut self) -> ReturnCode;
}

#[async_trait]
pub trait TubeControl {
    async fn exposure(&mut self, voltage: f64, current: f64) -> ReturnCode;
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
    pub scan_width: f64,
    pub tube_voltage: f64,
    pub tube_current: f64,
}

#[async_trait]
pub trait RowScanControl {
    async fn start_row_scan(&mut self, scan: RowScanParam) -> ReturnCode;
    async fn pause_row_scan(&mut self) -> ReturnCode;
    async fn resume_row_scan(&mut self) -> ReturnCode;
    async fn cancel_row_scan(&mut self) -> ReturnCode;
    async fn image_data(&self) -> Pin<Box<dyn futures_core::Stream<Item = RawImageData>>>;
    async fn row_scan_finished(&self) -> ReturnCode;
}
