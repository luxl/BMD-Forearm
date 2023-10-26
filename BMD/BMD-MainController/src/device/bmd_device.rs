use crate::hw_comm::bmd_frames::detector::{DetectorParam, DetectorState, Pong, SetEnabledBins};
use crate::hw_comm::bmd_frames::motor::{
    ConnectionState, Direction, EventXPositionReached, MotorState,
};
use crate::hw_comm::bmd_frames::power::PowerState;
use crate::hw_comm::bmd_frames::tube::{TubeParam, TubeState};
use crate::hw_comm::bmd_frames::{
    detector, keypad, motor, power, tube, HwResp, ReqCmd, RpCodec, RpConnError,
};
use crate::hw_comm::rpmsg_comm::RpMsgCommunicator;
use crate::hw_comm::{
    AdvancedMotorOperations, DetectorControl, DetectorRawInstructions, KeypadRawInstructions,
    MotorEvents, MotorRawInstructions, PowerRawInstructions, ReturnCode, RowScanControl,
    RowScanParam, ScanArmControl, ScanTableControl, TubeControl, TubeEvents, TubeRawInstructions,
};
use async_trait::async_trait;
use futures::{SinkExt, StreamExt};
use futures_core::Stream;
use std::collections::HashMap;
use std::fmt::{Display, Formatter};
use std::pin::Pin;
use tokio::sync::{broadcast, mpsc, oneshot};
use tokio_stream::wrappers::{BroadcastStream, ReceiverStream};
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
        let (hw_resp_tx, hw_resp_rx) = broadcast::channel::<HwResp>(16);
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
    cmd_route: HashMap<crate::hw_comm::CmdId, crossbeam_queue::ArrayQueue<oneshot::Sender<HwResp>>>,
}

impl CommandBridge {
    pub fn new(
        device_commander_tx: mpsc::Sender<ReqCmd>,
        device_commander_hw_resp_tx: broadcast::Sender<HwResp>,
    ) -> Self {
        let (upper_commander_tx, upper_commander_rx) = mpsc::channel(8);
        let (event_tx, event_rx) = broadcast::channel(8);
        let (data_tx, data_rx) = broadcast::channel(8);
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

    pub async fn serve(mut self) -> anyhow::Result<()> {
        let mut cmd_resp_rx = self.device_commander_hw_resp_tx.subscribe();
        // let mut event_rx = self.device_commander_hw_resp_tx.subscribe();
        // let mut data_rx = self.device_commander_hw_resp_tx.subscribe();
        let route = &self.cmd_route;
        tokio::join!(
            async move {
                // listen for events, drain run
                while let Ok(hw_resp) = self.event_rx.recv().await {}
            },
            async move {
                // listen for data, drain run
                while let Ok(hw_resp) = self.data_rx.recv().await {}
            },
            async move {
                // listen for upper command and then sent to device
                while let Some(cmd) = self.upper_commander_rx.recv().await {
                    let queue_opt = route.get(&cmd.payload.id);
                    if let Some(queue) = queue_opt {
                        let _ = queue.push(cmd.tx);
                    }
                    // todo: handle unregistered cmd id
                    let _ = self.device_commander_tx.send(cmd.payload).await;
                }
            },
            async move {
                while let Ok(hw_resp) = cmd_resp_rx.recv().await {
                    // handle resp
                    match hw_resp.id.into() {
                        crate::hw_comm::CmdIdType::Command => {
                            if let Some(queue) = route.get(&hw_resp.id) {
                                if let Some(tx) = queue.pop() {
                                    tx.send(hw_resp).unwrap();
                                }
                            }
                        }
                        crate::hw_comm::CmdIdType::Event => {
                            log::info!("get event with id: 0x{:X}", hw_resp.id);
                            self.event_tx.send(hw_resp).unwrap();
                        }
                        crate::hw_comm::CmdIdType::Data => {
                            self.data_tx.send(hw_resp).unwrap();
                        }
                    }
                }
            },
        );

        Ok(())
    }
}

#[async_trait]
impl TubeRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn ping_tube(&self) -> Result<tube::Pong, RpConnError> {
        let req = ReqCmd {
            id: crate::hw_comm::TUBE_PING,
            payload: None,
        };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg { payload: req, tx })
            .await
            .map_err(|_e| RpConnError {
                code: -999,
                msg: "internal send error, this is bug, should be fixed".to_string(),
            })?;
        let r = rx.await.unwrap().try_into()?;
        Ok(r)
    }

    async fn get_tube_state(&self) -> Result<TubeState, RpConnError> {
        let cmd = tube::GetState {};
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn get_tube_param(&self) -> Result<TubeParam, RpConnError> {
        let cmd = tube::GetTubeParam {};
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_tube_voltage_current(
        &self,
        voltage: f32,
        current: f32,
    ) -> Result<(), RpConnError> {
        let cmd = tube::SetVoltageCurrent { voltage, current };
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_x_ray_on_off(&self, is_on: bool) -> Result<(), RpConnError> {
        let cmd = tube::SetXRaySwitch { is_open: is_on };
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }
}

#[async_trait]
impl DetectorRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn ping_detector(&self) -> Result<Pong, RpConnError> {
        let cmd = detector::Ping {};
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn get_detector_state(&self) -> Result<DetectorState, RpConnError> {
        let cmd = detector::GetState {};
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn get_detector_param(&self) -> Result<DetectorParam, RpConnError> {
        let cmd = detector::GetParam {};
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_detector_sum_time(&self, sum_time_us: f32) -> Result<(), RpConnError> {
        let cmd = detector::SetSumTime { sum_time_us };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_detector_dead_time(&self, dead_time_us: f32) -> Result<(), RpConnError> {
        let cmd = detector::SetDeadTime { dead_time_us };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_detector_high_voltage(&self, high_voltage: f32) -> Result<(), RpConnError> {
        let cmd = detector::SetHighVol {
            voltage: high_voltage,
        };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_detector_start(&self, count: u32) -> Result<(), RpConnError> {
        let cmd = detector::SetStart { count };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_detector_enabled_bins(
        &self,
        bin_config: SetEnabledBins,
    ) -> Result<(), RpConnError> {
        let cmd = bin_config;
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_detector_bin_value(&self, id: u32, value: u32) -> Result<(), RpConnError> {
        let cmd = detector::SetBinValue { value, id };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn stop_acquisition(&self) -> Result<(), RpConnError> {
        let cmd = detector::AbortScan {};
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn reset_detector(&self) -> Result<(), RpConnError> {
        let cmd = detector::Reset {};
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }
}

#[async_trait]
impl MotorRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn ping_motor(&self, direction: Direction) -> Result<(), RpConnError> {
        let cmd = motor::Ping { direction };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn get_motor_state(&self, direction: Direction) -> Result<MotorState, RpConnError> {
        let cmd = motor::GetState { direction };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn get_motor_pos_speed(&self, direction: Direction) -> Result<(f32, f32), RpConnError> {
        let state = self.get_motor_state(direction).await;
        state.and_then(|e| match e.state {
            ConnectionState::Connected => Ok((e.current_pos, e.current_speed)),
            _ => Err(RpConnError {
                code: -1,
                msg: "unable get state, motor is fault or not connected".to_string(),
            }),
        })
    }

    async fn set_motor_position(
        &self,
        position: f32,
        direction: Direction,
    ) -> Result<(), RpConnError> {
        let cmd = motor::SetPosition {
            direction,
            position,
        };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_motor_speed(&self, speed: f32, direction: Direction) -> Result<(), RpConnError> {
        let cmd = motor::SetSpeed { direction, speed };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn motor_auto_reset(&self, direction: Direction) -> Result<(), RpConnError> {
        let cmd = motor::AutoReset { direction };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn release_motor(&self, direction: Direction) -> Result<(), RpConnError> {
        let cmd = motor::Release { direction };
        let (tx, rx) = oneshot::channel();
        self.send(UpperCmdMsg {
            payload: cmd.into(),
            tx,
        })
        .await
        .unwrap();
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }
}

#[async_trait]
impl PowerRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn ping_power(&self) -> Result<power::Pong, RpConnError> {
        let cmd = power::Ping {};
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn get_power_state(&self) -> Result<PowerState, RpConnError> {
        let cmd = power::GetState {};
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_tube_power(&self, is_on: bool) -> Result<(), RpConnError> {
        let cmd = power::SetTubePower { is_on };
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_motor_power(&self, is_on: bool) -> Result<(), RpConnError> {
        let cmd = power::SetMotorPower { is_on };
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }

    async fn set_laser_power(&self, is_on: bool) -> Result<(), RpConnError> {
        let cmd = power::SetLaserPower { is_on };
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }
}

#[async_trait]
impl KeypadRawInstructions for mpsc::Sender<UpperCmdMsg> {
    async fn set_keypad_lock_unlock(&self, is_lock: bool) -> Result<(), RpConnError> {
        let cmd = keypad::SetKeyLock { is_lock };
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
        let resp = rx.await.unwrap().try_into()?;
        Ok(resp)
    }
}
