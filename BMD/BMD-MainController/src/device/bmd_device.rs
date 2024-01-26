use crate::controller::bmd_control::FirmwareVersion;
use crate::hw_comm::bmd_frames::detector::{DetectorParam, DetectorState, Pong, SetEnabledBins};
use crate::hw_comm::bmd_frames::log_guard::SetLevel;
use crate::hw_comm::bmd_frames::motor::{
    ConnectionState, Direction, EventXPositionReached, MotorState, StableSpeedParam,
};
use crate::hw_comm::bmd_frames::power::PowerState;
use crate::hw_comm::bmd_frames::tube::{TubeParam, TubeState};
use crate::hw_comm::bmd_frames::{
    detector, keypad, log_guard, motor, power, tube, HwResp, ReqCmd, RpCodec, RpConnError,
};
use crate::hw_comm::rpmsg_comm::RpMsgCommunicator;
use crate::hw_comm::{
    bmd_frames, AdvancedMotorOperations, DetectorControl, DetectorRawInstructions,
    KeypadRawInstructions, LogInstructions, MotorEvents, MotorRawInstructions,
    PowerRawInstructions, ReturnCode, RowScanControl, RowScanParam, ScanArmControl,
    ScanTableControl, SendAndWaitResp, TubeControl, TubeEvents, TubeRawInstructions, DATA_ARR,
    EVENT_LOG,
};
use async_trait::async_trait;
use futures::{SinkExt, StreamExt};
use std::collections::HashMap;
use std::fmt::{Display, Formatter};
use std::pin::Pin;
use std::time::Duration;
use tokio::sync::{broadcast, mpsc, oneshot};
use tokio::time;
use tokio_util::codec::Framed;

enum ScanStatus {
    Idle,
    Scanning,
    Paused,
}

impl Display for ScanStatus {
    fn fmt(&self, f: &mut Formatter<'_>) -> std::fmt::Result {
        match self {
            ScanStatus::Scanning => write!(f, "scanning"),
            ScanStatus::Idle => write!(f, "idle"),
            ScanStatus::Paused => write!(f, "paused"),
        }
    }
}

pub struct BmdDevice {
    conn: RpMsgCommunicator,
    hw_resp_tx: broadcast::Sender<HwResp>,
    hw_resp_rx: broadcast::Receiver<HwResp>,
    req_tx: mpsc::Sender<ReqCmd>,
    req_rx: mpsc::Receiver<ReqCmd>,
}

impl BmdDevice {
    pub fn new(dev: &str) -> anyhow::Result<Self> {
        let conn = RpMsgCommunicator::open(dev)?;
        let (hw_resp_tx, hw_resp_rx) = broadcast::channel::<HwResp>(5000);
        let (req_tx, req_rx) = mpsc::channel::<ReqCmd>(32);
        Ok(Self {
            conn,
            hw_resp_tx,
            hw_resp_rx,
            req_tx,
            req_rx,
        })
    }

    pub fn cmd_and_resp_channels(&self) -> (mpsc::Sender<ReqCmd>, broadcast::Sender<HwResp>) {
        (self.req_tx.clone(), self.hw_resp_tx.clone())
    }

    pub async fn serve(mut self) -> anyhow::Result<()> {
        let (mut writer, mut reader) = Framed::new(self.conn, RpCodec).split::<ReqCmd>();
        tokio::try_join!(
            async move {
                // drain run
                while (self.hw_resp_rx.recv().await).is_ok() {}
                Ok(())
            },
            async move {
                // get resp and event from rpmsg
                while let Some(msg) = reader.next().await {
                    match msg {
                        Ok(r) => {
                            let _ = self.hw_resp_tx.send(r);
                        }
                        Err(e) => {}
                    }
                }
                Result::<(), std::io::Error>::Ok(())
            },
            async move {
                // write req-cmd to rpmsg
                while let Some(cmd) = self.req_rx.recv().await {
                    let _ = writer.send(cmd).await;
                }
                Ok(())
            }
        )?;

        Ok(())
    }
}

pub struct UpperCmdMsg {
    pub payload: ReqCmd,
    pub tx: oneshot::Sender<HwResp>,
}

pub struct CommandBridge {
    upper_commander_tx: mpsc::Sender<UpperCmdMsg>,
    upper_commander_rx: mpsc::Receiver<UpperCmdMsg>,
    device_commander_tx: mpsc::Sender<ReqCmd>,
    device_commander_hw_resp_tx: broadcast::Sender<HwResp>,
    event_tx: broadcast::Sender<HwResp>,
    event_rx: broadcast::Receiver<HwResp>,
    data_tx: broadcast::Sender<HwResp>,
    data_rx: broadcast::Receiver<HwResp>,
    log_tx: broadcast::Sender<HwResp>,
    log_rx: broadcast::Receiver<HwResp>,
    cmd_route: HashMap<crate::hw_comm::CmdId, crossbeam_queue::ArrayQueue<oneshot::Sender<HwResp>>>,
}

impl CommandBridge {
    pub fn new(
        device_commander_tx: mpsc::Sender<ReqCmd>,
        device_commander_hw_resp_tx: broadcast::Sender<HwResp>,
    ) -> Self {
        let (upper_commander_tx, upper_commander_rx) = mpsc::channel(8);
        let (event_tx, event_rx) = broadcast::channel(8);
        let (data_tx, data_rx) = broadcast::channel(4000);
        let (log_tx, log_rx) = broadcast::channel(2000);
        let mut cmd_route = HashMap::new();
        for cmd in crate::hw_comm::COMMAND_ARR {
            cmd_route.insert(*cmd, crossbeam_queue::ArrayQueue::new(4));
        }

        Self {
            upper_commander_tx,
            upper_commander_rx,
            device_commander_tx,
            device_commander_hw_resp_tx,
            event_tx,
            event_rx,
            data_tx,
            data_rx,
            log_tx,
            log_rx,
            cmd_route,
        }
    }

    pub fn cmd_tx(&self) -> mpsc::Sender<UpperCmdMsg> {
        self.upper_commander_tx.clone()
    }

    pub fn event_broadcast_tx(&self) -> broadcast::Sender<HwResp> {
        self.event_tx.clone()
    }

    pub fn data_broadcast_tx(&self) -> broadcast::Sender<HwResp> {
        self.data_tx.clone()
    }

    pub fn log_info_broadcast_tx(&self) -> broadcast::Sender<HwResp> {
        self.log_tx.clone()
    }

    pub async fn serve(mut self) -> anyhow::Result<()> {
        let mut cmd_resp_rx = self.device_commander_hw_resp_tx.subscribe();
        // let mut event_rx = self.device_commander_hw_resp_tx.subscribe();
        // let mut data_rx = self.device_commander_hw_resp_tx.subscribe();
        let route = &self.cmd_route;
        tokio::join!(
            async move {
                // listen for events, drain run
                while let Ok(_) = self.event_rx.recv().await {}
            },
            async move {
                // listen for data, drain run
                while let Ok(_) = self.data_rx.recv().await {}
            },
            async move {
                // listen for log data, drain run
                while let Ok(_) = self.log_rx.recv().await {}
            },
            async move {
                // listen for upper command and then sent to device
                while let Some(cmd) = self.upper_commander_rx.recv().await {
                    let queue_opt = route.get(&cmd.payload.id);
                    if let Some(queue) = queue_opt {
                        // if queue is full, remove the oldest one
                        // this will happen when cmd resp timeout, so it is OK to ignore old ones
                        let _ = queue.force_push(cmd.tx);
                    } else {
                        log::error!(
                            "un-register cmd id--0x{:X} in queue, fix-me!!!",
                            cmd.payload.id
                        );
                    }
                    // todo: handle unregistered cmd id
                    let _ = self.device_commander_tx.send(cmd.payload).await;
                }
            },
            async move {
                while let Ok(hw_resp) = cmd_resp_rx.recv().await {
                    // handle resp
                    let is_ack = hw_resp.flag & 0x01 == 0x01;
                    if is_ack {
                        if let Some(queue) = route.get(&hw_resp.id) {
                            let id = hw_resp.id;
                            while let Some(tx) = queue.pop() {
                                if id != 0x201
                                    && id != 0x301
                                    && id != 0x401
                                    && id != 0x501
                                    && id != 0x601
                                {
                                    log::info!("get ack for cmd: 0x{:X}", id);
                                }

                                // it is possible that last cmd timeout, but it's tx is still in the queue,
                                // so we need to ignore it
                                if tx.is_closed() {
                                    continue;
                                } else {
                                    tx.send(hw_resp).unwrap();
                                    // find the first opened tx and the break
                                    break;
                                }
                            }
                        }
                        continue;
                    }

                    let is_data = DATA_ARR.contains(&hw_resp.id);
                    if is_data {
                        // log::info!("get data with id: 0x{:X}", hw_resp.id);
                        self.data_tx.send(hw_resp).unwrap();
                        continue;
                    }

                    // log data
                    if hw_resp.id == EVENT_LOG {
                        self.log_tx.send(hw_resp).unwrap();
                        continue;
                    }

                    // if it is not ack or data, then it is event
                    if hw_resp.id != EVENT_LOG {
                        log::info!("get event with id: 0x{:X}", hw_resp.id);
                    }
                    self.event_tx.send(hw_resp).unwrap();
                }
            },
        );

        Ok(())
    }
}

#[async_trait]
impl SendAndWaitResp for mpsc::Sender<UpperCmdMsg> {
    async fn send_wait_resp_with_timeout<T, V>(
        &self,
        cmd: T,
        err_msg: String,
    ) -> Result<V, RpConnError>
    where
        T: Send + Into<ReqCmd>,
        V: TryFrom<HwResp, Error = RpConnError>,
    {
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .map_err(|_e| RpConnError {
            code: -999,
            msg: "internal send error, this is bug, should be fixed".to_string(),
        })?;
        tokio::select! {
            v = rx => {
                return match v {
                    Ok(v) => v.try_into(),
                    Err(e) => {
                        log::error!("recv error in {}, tx dropped", err_msg);
                        Err(RpConnError {
                            code: -999,
                            msg: format!("{:?}", e).to_string(),
                        })
                    }
                 }
            },
            _ = time::sleep(Duration::from_millis(500)) => {
                return Err(RpConnError{
                    code: -999,
                    msg: "timeout".to_string()
                })
            }
        }
    }
}

#[async_trait]
impl TubeRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn ping_tube(&self) -> Result<tube::Pong, RpConnError> {
        let req = ReqCmd {
            id: crate::hw_comm::TUBE_PING,
            payload: None,
        };
        self.send_wait_resp_with_timeout(req, "ping_tube".to_string())
            .await
    }

    async fn get_tube_state(&self) -> Result<TubeState, RpConnError> {
        let cmd = tube::GetState {};
        self.send_wait_resp_with_timeout(cmd, "get_tube_state".to_string())
            .await
    }

    async fn get_tube_param(&self) -> Result<TubeParam, RpConnError> {
        let cmd = tube::GetTubeParam {};
        self.send_wait_resp_with_timeout(cmd, "get_tube_param".to_string())
            .await
    }

    async fn set_tube_voltage_current(
        &self,
        voltage: f64,
        current: f64,
    ) -> Result<(), RpConnError> {
        let cmd = tube::SetVoltageCurrent { voltage, current };
        self.send_wait_resp_with_timeout(cmd, "set_tube_voltage_current".to_string())
            .await
    }

    async fn set_x_ray_on_off(&self, is_on: bool) -> Result<(), RpConnError> {
        let cmd = tube::SetXRaySwitch { is_open: is_on };
        self.send_wait_resp_with_timeout(cmd, "set_x_ray_on_off".to_string())
            .await
    }
}

#[async_trait]
impl DetectorRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn ping_detector(&self) -> Result<Pong, RpConnError> {
        let cmd = detector::Ping {};
        self.send_wait_resp_with_timeout(cmd, "ping_detector".to_string())
            .await
    }

    async fn get_detector_state(&self) -> Result<DetectorState, RpConnError> {
        let cmd = detector::GetState {};
        self.send_wait_resp_with_timeout(cmd, "get_detector_state".to_string())
            .await
    }

    async fn get_detector_param(&self) -> Result<DetectorParam, RpConnError> {
        let cmd = detector::GetParam {};
        self.send_wait_resp_with_timeout(cmd, "get_detector_param".to_string())
            .await
    }

    async fn set_detector_sum_time(&self, sum_time_us: f64) -> Result<(), RpConnError> {
        let cmd = detector::SetSumTime { sum_time_us };
        self.send_wait_resp_with_timeout(cmd, "set_detector_sum_time".to_string())
            .await
    }

    async fn set_detector_dead_time(&self, dead_time_us: f64) -> Result<(), RpConnError> {
        let cmd = detector::SetDeadTime { dead_time_us };
        self.send_wait_resp_with_timeout(cmd, "set_detector_dead_time".to_string())
            .await
    }

    async fn set_detector_high_voltage(&self, high_voltage: f64) -> Result<(), RpConnError> {
        let cmd = detector::SetHighVol {
            voltage: high_voltage,
        };
        self.send_wait_resp_with_timeout(cmd, "set_detector_high_voltage".to_string())
            .await
    }

    async fn set_detector_start(&self, count: u32) -> Result<(), RpConnError> {
        let cmd = detector::SetStart { count };
        self.send_wait_resp_with_timeout(cmd, "set_detector_start".to_string())
            .await
    }

    async fn set_detector_enabled_bins(
        &self,
        bin_config: SetEnabledBins,
    ) -> Result<(), RpConnError> {
        let cmd = bin_config;
        self.send_wait_resp_with_timeout(cmd, "set_detector_enabled_bins".to_string())
            .await
    }

    async fn set_detector_bin_value(&self, id: u32, value: u32) -> Result<(), RpConnError> {
        let cmd = detector::SetBinValue { value, id };
        self.send_wait_resp_with_timeout(cmd, "set_detector_bin_value".to_string())
            .await
    }

    async fn stop_acquisition(&self) -> Result<(), RpConnError> {
        let cmd = detector::AbortScan {};
        self.send_wait_resp_with_timeout(cmd, "stop_acquisition".to_string())
            .await
    }

    async fn reset_detector(&self) -> Result<(), RpConnError> {
        let cmd = detector::Reset {};
        self.send_wait_resp_with_timeout(cmd, "reset_detector".to_string())
            .await
    }
}

#[async_trait]
impl MotorRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn ping_motor(&self, direction: Direction) -> Result<(), RpConnError> {
        let cmd = motor::Ping { direction };
        self.send_wait_resp_with_timeout(cmd, "ping_motor".to_string())
            .await
    }

    async fn get_motor_state(&self, direction: Direction) -> Result<MotorState, RpConnError> {
        let cmd = motor::GetState { direction };
        self.send_wait_resp_with_timeout(cmd, "get_motor_state".to_string())
            .await
    }

    async fn get_motor_pos_speed(&self, direction: Direction) -> Result<(f64, f64), RpConnError> {
        let state = self.get_motor_state(direction).await;
        state.and_then(|e| match e.state.is_ok() {
            true => Ok((e.current_pos, e.current_speed)),
            _ => Err(RpConnError {
                code: -1,
                msg: "unable get state, motor is fault or not connected".to_string(),
            }),
        })
    }

    async fn set_motor_position(
        &self,
        position: f64,
        direction: Direction,
    ) -> Result<(), RpConnError> {
        let cmd = motor::SetPosition {
            direction,
            position,
        };
        self.send_wait_resp_with_timeout(cmd, "set_motor_position".to_string())
            .await
    }

    async fn set_motor_speed(
        &self,
        speed: f64,
        direction: Direction,
        stable_speed_param: Option<StableSpeedParam>,
    ) -> Result<(), RpConnError> {
        let cmd = motor::SetSpeed {
            direction,
            speed,
            stable_speed_param,
        };
        self.send_wait_resp_with_timeout(cmd, "set_motor_speed".to_string())
            .await
    }

    async fn motor_auto_reset(&self, direction: Direction) -> Result<(), RpConnError> {
        let cmd = motor::AutoReset { direction };
        self.send_wait_resp_with_timeout(cmd, "motor_auto_reset".to_string())
            .await
    }

    async fn release_motor(&self, direction: Direction) -> Result<(), RpConnError> {
        let cmd = motor::Release { direction };
        self.send_wait_resp_with_timeout(cmd, "release_motor".to_string())
            .await
    }
}

#[async_trait]
impl PowerRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn ping_power(&self) -> Result<power::Pong, RpConnError> {
        let cmd = power::Ping {};
        self.send_wait_resp_with_timeout(cmd, "ping_power".to_string())
            .await
    }

    async fn get_power_state(&self) -> Result<PowerState, RpConnError> {
        let cmd = power::GetState {};
        self.send_wait_resp_with_timeout(cmd, "get_power_state".to_string())
            .await
    }

    async fn set_tube_power(&self, is_on: bool) -> Result<(), RpConnError> {
        let cmd = power::SetTubePower { is_on };
        self.send_wait_resp_with_timeout(cmd, "set_tube_power".to_string())
            .await
    }

    async fn set_motor_power(&self, is_on: bool) -> Result<(), RpConnError> {
        let cmd = power::SetMotorPower { is_on };
        self.send_wait_resp_with_timeout(cmd, "set_motor_power".to_string())
            .await
    }

    async fn set_laser_power(&self, is_on: bool) -> Result<(), RpConnError> {
        let cmd = power::SetLaserPower { is_on };
        self.send_wait_resp_with_timeout(cmd, "set_laser_power".to_string())
            .await
    }
}

#[async_trait]
impl KeypadRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn set_keypad_lock_unlock(&self, is_lock: bool) -> Result<(), RpConnError> {
        let cmd = keypad::SetKeyLock { is_lock };
        self.send_wait_resp_with_timeout(cmd, "set_keypad_lock_unlock".to_string())
            .await
    }
}

#[async_trait]
impl LogInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn get_firmware_version(&self) -> Result<FirmwareVersion, RpConnError> {
        let cmd = log_guard::GetVersion;
        self.send_wait_resp_with_timeout(cmd, "set_keypad_lock_unlock".to_string())
            .await
    }

    async fn set_log_level(&self, level: i32) -> Result<(), RpConnError> {
        let cmd = SetLevel { level };
        self.send_wait_resp_with_timeout(cmd, "set_log_level".to_string())
            .await
    }
}

impl TryFrom<HwResp> for FirmwareVersion {
    type Error = RpConnError;

    fn try_from(value: HwResp) -> Result<Self, Self::Error> {
        value.validate_flag("Log: get firm-version failed")?;
        let len = value.len as usize;

        Ok(Self {
            version: value.data.to_vec(),
        })
    }
}
