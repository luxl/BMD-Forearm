use crate::controller::bmd_control::{CmdResp, DevicePowerState, RowScanFinished, RowScanPosition, ScanResult, StartScanReq};
use crate::device::bmd_device::UpperCmdMsg;
use crate::device::{DeviceComponent, GrpcRequest};
use crate::hw_comm::bmd_frames::motor::{Direction, StableSpeedParam};
use crate::hw_comm::bmd_frames::{detector, motor, HwResp, RespFlag, RpConnError};
use crate::hw_comm::{
    bmd_frames, AdvancedDetectorOperations, AdvancedMotorOperations, AdvancedTubeOperations,
    DetectorEvents, DetectorRawInstructions, KeypadRawInstructions, MotorEvents,
    MotorRawInstructions, PcConnLostEvents, PowerEvents, PowerRawInstructions, TubeEvents,
    TubeRawInstructions, DETECTOR_LENGTH,
};
use async_trait::async_trait;

use bytes::{Bytes, BytesMut};

use crate::controller::bmd_control;
use crate::hw_comm::bmd_frames::detector::SetEnabledBins;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::broadcast::Sender;
use tokio::sync::{broadcast, mpsc, Mutex};
use tokio::time;
use tokio_stream::wrappers::BroadcastStream;
use tokio_stream::StreamExt;

pub struct ScanScheduler {
    grpc_req_tx: mpsc::Sender<GrpcRequest>,
    grpc_req_rx: mpsc::Receiver<GrpcRequest>,
    upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
    event_broadcast_tx: broadcast::Sender<HwResp>,
    data_broadcast_tx: broadcast::Sender<HwResp>,
    pause_scan_tx: broadcast::Sender<()>,
    pause_scan_rx: broadcast::Receiver<()>,
    resume_scan_tx: broadcast::Sender<()>,
    resume_scan_rx: broadcast::Receiver<()>,
    stop_scan_tx: broadcast::Sender<()>,
    stop_scan_rx: broadcast::Receiver<()>,
    scan_state: Arc<Mutex<ScanState>>,
    // motor_reset_state: Arc<Mutex<MotorResetState>>,
    row_scan_result_tx: broadcast::Sender<RowScanFinished>,
    row_scan_result_rx: broadcast::Receiver<RowScanFinished>,
    scan_result_tx: broadcast::Sender<ScanResult>,
    scan_result_rx: broadcast::Receiver<ScanResult>,
    data_buff: Arc<Mutex<BytesMut>>,
    scan_state_tx: broadcast::Sender<ScanState>,
    scan_state_rx: broadcast::Receiver<ScanState>,
    motor_reset_state_tx: broadcast::Sender<MotorResetState>,
    motor_reset_state_rx: broadcast::Receiver<MotorResetState>,
}

impl ScanScheduler {
    pub fn new(
        upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
        event_broadcast_tx: broadcast::Sender<HwResp>,
        data_broadcast_tx: broadcast::Sender<HwResp>,
    ) -> Self {
        let (grpc_req_tx, grpc_req_rx) = mpsc::channel(8);
        let (pause_scan_tx, pause_scan_rx) = broadcast::channel(2);
        let (resume_scan_tx, resume_scan_rx) = broadcast::channel(2);
        let (stop_scan_tx, stop_scan_rx) = broadcast::channel(2);
        let (row_scan_result_tx, row_scan_result_rx) = broadcast::channel(2);
        let (scan_result_tx, scan_result_rx) = broadcast::channel(2);
        let (scan_state_tx, scan_state_rx) = broadcast::channel(2);
        let (motor_reset_state_tx, motor_reset_state_rx) = broadcast::channel(2);
        Self {
            grpc_req_tx,
            grpc_req_rx,
            upper_cmd_tx,
            event_broadcast_tx,
            data_broadcast_tx,
            pause_scan_tx,
            pause_scan_rx,
            resume_scan_tx,
            resume_scan_rx,
            stop_scan_tx,
            stop_scan_rx,
            scan_state: Arc::new(Mutex::new(ScanState::Idle)),
            // motor_reset_state: Arc::new(Mutex::new(MotorResetState { arm_reset_ok: false, table_reset_ok: false })),
            row_scan_result_tx,
            row_scan_result_rx,
            scan_result_tx,
            scan_result_rx,
            data_buff: Arc::new(Mutex::new(BytesMut::with_capacity(1024))),
            scan_state_tx,
            scan_state_rx,
            motor_reset_state_tx,
            motor_reset_state_rx,
        }
    }

    pub fn get_grpc_req_tx(&self) -> mpsc::Sender<GrpcRequest> {
        self.grpc_req_tx.clone()
    }

    pub fn get_scan_state_tx(&self) -> broadcast::Sender<ScanState> {
        self.scan_state_tx.clone()
    }

    pub fn get_motor_reset_state_tx(&self) -> broadcast::Sender<MotorResetState> {
        self.motor_reset_state_tx.clone()
    }

    pub fn get_row_scan_result_tx(&self) -> broadcast::Sender<RowScanFinished> {
        self.row_scan_result_tx.clone()
    }

    pub fn get_scan_result_tx(&self) -> broadcast::Sender<ScanResult> {
        self.scan_result_tx.clone()
    }

    pub async fn get_scan_data_tx(&self) -> broadcast::Sender<Bytes> {
        let data = self.data_broadcast_tx.subscribe();
        let mut resp_stream = BroadcastStream::new(data);
        let (tx, mut rx) = broadcast::channel::<Bytes>(5000);
        let tx_clone = tx.clone();
        let buff = self.data_buff.clone();
        tokio::spawn(async move { while rx.recv().await.is_ok() {} });
        // only send data when we are in scan/paused progress
        tokio::spawn(async move {
            // let mut buff = BytesMut::new();
            while let Some(v) = resp_stream.next().await {
                match v {
                    Ok(resp) => {
                        let flag: Result<bmd_frames::RespFlag, RpConnError> = resp.flag.try_into();
                        match flag {
                            Ok(ff) => match ff {
                                RespFlag::StreamEnd => {
                                    buff.lock().await.extend_from_slice(resp.data.as_ref());
                                    let len = buff.lock().await.len();
                                    let r = tx.send(buff.lock().await.split_to(len).freeze());
                                    if r.is_err() {
                                        log::error!("send combined data failed");
                                        continue;
                                    }
                                }
                                RespFlag::EventOrStream => {
                                    buff.lock().await.extend_from_slice(resp.data.as_ref());
                                }
                                _ => {
                                    log::warn!("not a data resp, something is wrong, fix-me");
                                }
                            },
                            Err(e) => {
                                log::warn!(
                                    "resp flag error for data resp, something is wrong: {}",
                                    e
                                );
                            }
                        }
                    }
                    Err(e) => {
                        log::warn!("broadcast error in data stream, which should be avoid");
                    }
                }
            }
            log::error!("send combined data stream exit, this is bug, fix me");
        });

        tx_clone
    }

    pub async fn serve(mut self) -> anyhow::Result<()> {
        tokio::spawn(async move {
            tokio::join!(
                async move { while (self.pause_scan_rx.recv().await).is_ok() {} },
                async move { while (self.stop_scan_rx.recv().await).is_ok() {} },
                async move { while (self.resume_scan_rx.recv().await).is_ok() {} },
                async move { while (self.row_scan_result_rx.recv().await).is_ok() {} },
                async move { while (self.scan_result_rx.recv().await).is_ok() {} },
                async move { while self.scan_state_rx.recv().await.is_ok() {} },
                async move { while self.motor_reset_state_rx.recv().await.is_ok() {} },
            );
        });

        while let Some(grpc_req) = self.grpc_req_rx.recv().await {
            match grpc_req {
                GrpcRequest::PowerState { resp_tx } => {
                    log::info!("get power state request");
                    let r = self.upper_cmd_tx.get_power_state().await;
                    match r {
                        Ok(s) => {
                            resp_tx.send(DevicePowerState {
                                is_laser_on: s.laser_on,
                                is_x_motor_on: s.x_motor_on,
                                is_y_motor_on: s.y_motor_on,
                                is_tube_on: s.tube_on,
                            }).unwrap();
                        }
                        Err(e) => {
                            log::error!("get power state failed: {}", e);
                        }
                    }
                }
                GrpcRequest::PowerControl { component, is_on, resp_tx } => {
                    log::info!("get power control request");
                    let r = match component {
                        DeviceComponent::Motor => {
                            let _ = self.motor_reset_state_tx.send(MotorResetState {
                                arm_reset_ok: false,
                                table_reset_ok: false,
                            });
                            self.upper_cmd_tx.set_motor_power(is_on).await
                        }
                        DeviceComponent::Tube => self.upper_cmd_tx.set_tube_power(is_on).await,
                        DeviceComponent::Detector => Ok(()),
                        DeviceComponent::Laser => self.upper_cmd_tx.set_laser_power(is_on).await,
                        DeviceComponent::Keypad => Ok(()),
                    };

                    match r {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set power failed: {}", e);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::KeypadLock { lock, resp_tx } => {
                    log::info!("get keypad-lock-unlock request");
                    let r = self.upper_cmd_tx.set_keypad_lock_unlock(lock).await;
                    match r {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set keypad lock-unlock failed");
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::LaserPower { on, resp_tx } => {
                    log::info!("get laser-power request");
                    let r = self.upper_cmd_tx.set_laser_power(on).await;
                    match r {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set laser-power failed");
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::TableReset { is_block, resp_tx } => {
                    log::info!("get reset Y motor request");
                    if is_block {
                        let event_broadcast_tx = self.event_broadcast_tx.clone();
                        let upper_cmd_tx = self.upper_cmd_tx.clone();
                        tokio::spawn(async move {
                            let wait_resp = upper_cmd_tx
                                .reset_y_motor_and_wait(event_broadcast_tx)
                                .await;
                            match wait_resp {
                                Ok(_) => {
                                    log::info!("reset and wait Y motor success");
                                    resp_tx.send(().into()).unwrap();
                                }
                                Err(e) => {
                                    log::error!(
                                        "reset and wait Y motor failed with error: {}",
                                        e.msg
                                    );
                                    resp_tx.send(e.into()).unwrap();
                                }
                            };
                        });
                        continue;
                    }
                    let r1 = tokio::select! {
                        v = self.upper_cmd_tx.motor_auto_reset(Direction::Y) => v,
                        _ = time::sleep(Duration::from_millis(1000)) => Err(RpConnError{code: -1, msg: "reset y motor timeout".to_string()})
                    };
                    match r1 {
                        Ok(_) => {
                            log::info!("reset Y motor success");
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("reset Y motor failed with error: {}", e.msg);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::TableMove {
                    position,
                    speed,
                    is_block,
                    resp_tx,
                } => {
                    log::info!("get set Y motor speed and position request");
                    let event_broadcast_tx = self.event_broadcast_tx.clone();
                    let upper_cmd_tx = self.upper_cmd_tx.clone();
                    if is_block {
                        tokio::spawn(async move {
                            let wait_resp = upper_cmd_tx
                                .move_y_motor_and_wait(position, speed, event_broadcast_tx)
                                .await;
                            match wait_resp {
                                Ok(_) => {
                                    log::info!("move and wait Y success");
                                    resp_tx.send(().into()).unwrap();
                                }
                                Err(e) => {
                                    log::error!("move and wait Y failed with error: {}", e.msg);
                                    resp_tx.send(e.into()).unwrap();
                                }
                            };
                        });
                        continue;
                    }
                    // let r = tokio::select! {
                    //     v = self.upper_cmd_tx.set_motor_speed(speed, Direction::Y, None) => v,
                    //     _ = time::sleep(Duration::from_millis(1000)) => Err(RpConnError{code: -1, msg: "set y motor speed timeout".to_string()})
                    // };
                    // if let Err(e) = r {
                    //     log::error!("set Y motor speed failed with error: {}", e.msg);
                    //     resp_tx.send(e.into()).unwrap();
                    //     continue;
                    // }

                    let r0 = tokio::select! {
                        v = self.upper_cmd_tx.set_motor_position(position, Direction::Y) => v,
                        _ = time::sleep(Duration::from_millis(1000)) => Err(RpConnError{code: -1, msg: "set y position timeout".to_string()})
                    };
                    match r0 {
                        Ok(_) => {
                            log::info!("set Y motor position and speed success");
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set Y motor position failed with error: {}", e.msg);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::TableStop { resp_tx } => {
                    log::info!("get stop Y motor request");
                    let r = tokio::select! {
                        v = self.upper_cmd_tx.set_motor_speed(0.0, Direction::Y, None) => v,
                        _ = time::sleep(Duration::from_millis(1000)) => Err(RpConnError{code: -1, msg: "set y motor speed timeout".to_string()})
                    };
                    match r {
                        Ok(_) => {
                            log::info!("stop Y motor command send success");
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("stop Y motor command send failed with error: {}", e.msg);
                            resp_tx.send(().into()).unwrap();
                        }
                    }
                }
                GrpcRequest::ArmReset { is_block, resp_tx } => {
                    log::info!("get reset X motor request");
                    if is_block {
                        let event_broadcast_tx = self.event_broadcast_tx.clone();
                        let upper_cmd_tx = self.upper_cmd_tx.clone();
                        tokio::spawn(async move {
                            let wait_resp = upper_cmd_tx
                                .reset_x_motor_and_wait(event_broadcast_tx)
                                .await;
                            match wait_resp {
                                Ok(_) => {
                                    log::info!("reset and wait X motor success");
                                    resp_tx.send(().into()).unwrap();
                                }
                                Err(e) => {
                                    log::error!(
                                        "reset and wait X motor failed with error: {}",
                                        e.msg
                                    );
                                    resp_tx.send(e.into()).unwrap();
                                }
                            };
                        });
                        continue;
                    }
                    let r1 = tokio::select! {
                        v = self.upper_cmd_tx.motor_auto_reset(Direction::X) => v,
                        _ = time::sleep(Duration::from_millis(1000)) => Err(RpConnError{code: -1, msg: "reset x motor timeout".to_string()})
                    };
                    match r1 {
                        Ok(_) => {
                            log::info!("reset X motor success");
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("reset X motor failed with error: {}", e.msg);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::ArmMove {
                    position,
                    speed,
                    is_block,
                    resp_tx,
                } => {
                    log::info!("get set X motor speed and position request");
                    if is_block {
                        let event_broadcast_tx = self.event_broadcast_tx.clone();
                        let upper_cmd_tx = self.upper_cmd_tx.clone();
                        tokio::spawn(async move {
                            let wait_resp = upper_cmd_tx
                                .move_x_motor_and_wait(position, speed, event_broadcast_tx)
                                .await;
                            match wait_resp {
                                Ok(_) => {
                                    log::info!("move and wait X success");
                                    resp_tx.send(().into()).unwrap();
                                }
                                Err(e) => {
                                    log::error!("move and wait X failed with error: {}", e.msg);
                                    resp_tx.send(e.into()).unwrap();
                                }
                            };
                        });
                        continue;
                    }

                    let r1 = tokio::select! {
                        v = self.upper_cmd_tx.set_motor_position(position, Direction::X) => v,
                        _ = time::sleep(Duration::from_millis(1000)) => Err(RpConnError{code: -1, msg: "set x motor position timeout".to_string()})
                    };
                    match r1 {
                        Ok(_) => {
                            log::info!("set X motor position success");
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set X motor position failed with error: {}", e.msg);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::ArmStop { resp_tx } => {
                    log::info!("get stop X motor request");
                    let r = tokio::select! {
                        v = self.upper_cmd_tx.set_motor_speed(0.0, Direction::X, None) => v,
                        _ = time::sleep(Duration::from_millis(1000)) => Err(RpConnError{code: -1, msg: "timeout".to_string()})
                    };
                    match r {
                        Ok(_) => {
                            log::info!("stop X motor command send success");
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("stop X motor command send failed: {}", e.msg);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::TubeStartExp {
                    voltage,
                    current,
                    resp_tx,
                } => {
                    log::info!("get set tube and start x-ray request");
                    match self
                        .upper_cmd_tx
                        .set_tube_voltage_current(voltage, current)
                        .await
                    {
                        Ok(_) => match self.upper_cmd_tx.set_x_ray_on_off(true).await {
                            Ok(_) => {
                                resp_tx.send(().into()).unwrap();
                            }
                            Err(e) => {
                                log::error!("set x-ray ON failed: {}", e);
                                resp_tx.send(e.into()).unwrap();
                                continue;
                            }
                        },
                        Err(e) => {
                            log::error!("set tube current-voltage failed: {}", e);
                            resp_tx.send(e.into()).unwrap();
                            continue;
                        }
                    }
                }
                GrpcRequest::TubeStopExp { resp_tx } => {
                    log::info!("get stop x-ray request");
                    let r = tokio::select! {
                        v = self.upper_cmd_tx.set_x_ray_on_off(false) => v,
                        _ = time::sleep(Duration::from_millis(1000)) => Err(RpConnError{code: -1, msg: "stop x-ray timeout".to_string()})
                    };
                    match r {
                        Ok(_) => {
                            log::info!("stop x-ray send success");
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("{}", format!("stop x-ray failed: {}", e.msg));
                            if resp_tx.send(e.into()).is_err() {
                                log::error!("send resp failed, rx dropped")
                            }
                        }
                    }
                }
                GrpcRequest::DetectorGetState { resp_tx } => {
                    match self.upper_cmd_tx.get_detector_state().await {
                        Ok(r) => {
                            resp_tx
                                .send(bmd_control::DetectorState {
                                    state: r.state.to_string(),
                                    pfb_temp: r.pfb_temp,
                                    pcm0_temp: r.pcm0_temp,
                                    pcm1_temp: r.pcm1_temp,
                                    high_voltage: r.high_vol,
                                })
                                .unwrap();
                        }
                        Err(e) => {
                            log::error!("get detector state with error: {}", e);
                        }
                    }
                }
                GrpcRequest::DetectorSetParam {
                    sum_time,
                    dead_time,
                    high_voltage,
                    resp_tx,
                } => {
                    let r = self
                        .upper_cmd_tx
                        .prepare_detector(sum_time, dead_time, high_voltage, vec![])
                        .await;
                    match r {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("prepare detector failed: {}", e);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::DetectorGetParam { resp_tx } => {
                    match self.upper_cmd_tx.get_detector_param().await {
                        Ok(r) => {
                            resp_tx
                                .send(bmd_control::DetectorParam {
                                    sum_time: r.sum_time_us,
                                    dead_time: r.dead_time_us,
                                })
                                .unwrap();
                        }
                        Err(e) => {
                            log::error!("get detector param failed: {}", e);
                        }
                    }
                }
                GrpcRequest::DetectorStart { count, resp_tx } => {
                    match self.upper_cmd_tx.set_detector_start(count as u32).await {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set detector start failed: {}", e);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::DetectorStop { resp_tx } => {
                    match self.upper_cmd_tx.stop_acquisition().await {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set detector stop failed: {}", e);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::DetectorSetBinEnable { config, resp_tx } => {
                    match self
                        .upper_cmd_tx
                        .set_detector_enabled_bins(SetEnabledBins {
                            bin0: config.bin0,
                            bin1: config.bin1,
                            bin2: config.bin2,
                            bin3: config.bin3,
                            bin4: config.bin4,
                        })
                        .await
                    {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set detector bin enable failed: {}", e);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::DetectorSetBinValue { value, resp_tx } => {
                    let r0 = self
                        .upper_cmd_tx
                        .set_detector_bin_value(0, value.bin0)
                        .await;
                    if let Err(e) = r0 {
                        resp_tx.send(e.into()).unwrap();
                        continue;
                    }
                    let r1 = self
                        .upper_cmd_tx
                        .set_detector_bin_value(1, value.bin0)
                        .await;
                    if let Err(e) = r1 {
                        resp_tx.send(e.into()).unwrap();
                        continue;
                    }
                    let r2 = self
                        .upper_cmd_tx
                        .set_detector_bin_value(2, value.bin0)
                        .await;
                    if let Err(e) = r2 {
                        resp_tx.send(e.into()).unwrap();
                        continue;
                    }
                    let r3 = self
                        .upper_cmd_tx
                        .set_detector_bin_value(3, value.bin0)
                        .await;
                    if let Err(e) = r3 {
                        resp_tx.send(e.into()).unwrap();
                        continue;
                    }
                    let r4 = self
                        .upper_cmd_tx
                        .set_detector_bin_value(4, value.bin0)
                        .await;
                    if let Err(e) = r4 {
                        resp_tx.send(e.into()).unwrap();
                        continue;
                    }
                    resp_tx.send(().into()).unwrap();
                }
                GrpcRequest::DetectorSetHighVoltage { voltage, resp_tx } => {
                    match self.upper_cmd_tx.set_detector_high_voltage(voltage).await {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set detector high voltage failed: {}", e);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::DetectorReset { resp_tx } => {
                    match self.upper_cmd_tx.reset_detector().await {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("reset detector failed: {}", e);
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }

                GrpcRequest::StartScan { req, resp_tx } => {
                    let scan_id = req.scan_id.clone();
                    log::info!("get start scan request:scan_id--{0} width--{1}, length--{2}, voltage--{3}, current--{4}\n\t", req.scan_id, req.scan_width, req.scan_length, req.tube_voltage, req.tube_current);
                    // do not start scan if we are in scanning state
                    if self.scan_state.lock().await.is_scanning() {
                        resp_tx
                            .send(CmdResp {
                                code: -1,
                                desc: "already in scan state, unable to start new scan".to_string(),
                            })
                            .unwrap();
                        continue;
                    }
                    // response to request
                    resp_tx
                        .send(CmdResp {
                            code: 0,
                            desc: "success".to_string(),
                        })
                        .unwrap();

                    // turn off laser
                    if let Err(e) = self.upper_cmd_tx.set_laser_power(false).await {
                        log::warn!("turn off laser failed: {}", e);
                    }

                    time::sleep(Duration::from_millis(5)).await;

                    // disable keypad
                    if let Err(e) = self.upper_cmd_tx.set_keypad_lock_unlock(true).await {
                        log::warn!("lock keypad when start scan failed: {}", e);
                    }

                    // start a new scan progress
                    let upper_cmd_tx = self.upper_cmd_tx.clone();
                    let event_broadcast_tx = self.event_broadcast_tx.clone();
                    let row_scan_result_tx = self.row_scan_result_tx.clone();
                    let scan_result_tx = self.scan_result_tx.clone();
                    let pause_rx = self.pause_scan_tx.subscribe();
                    let stop_rx = self.stop_scan_tx.subscribe();
                    let resume_rx = self.resume_scan_tx.subscribe();
                    // let (state_tx, state_rx) = mpsc::channel::<ScanState>(2);
                    let state_clone = self.scan_state.clone();
                    // subscribe tube fail event, abort scan if received
                    let scan_result_tx2 = self.scan_result_tx.clone();
                    let state_tx = self.scan_state_tx.clone();
                    let state_rx = self.scan_state_tx.subscribe();
                    let state_tx2 = self.scan_state_tx.clone();
                    let tube_disconnected_stream = self
                        .event_broadcast_tx
                        .tube_disconnected_event()
                        .map(|e| ());
                    let tube_runtime_error = self
                        .event_broadcast_tx
                        .tube_runtime_error_event()
                        .map(|e| ());
                    let tube_fatal_stream =
                        self.event_broadcast_tx.tube_fatal_error_event().map(|e| ());
                    let emergency_stop_stream =
                        self.event_broadcast_tx.emergency_stop_event().map(|e| ());
                    let x_motor_fault_event =
                        self.event_broadcast_tx.get_x_fault_event().map(|e| ());
                    let y_motor_fault_event =
                        self.event_broadcast_tx.get_y_fault_event().map(|e| ());
                    let motor_fault_stream = x_motor_fault_event.merge(y_motor_fault_event);
                    let pc_conn_lost_stream =
                        self.event_broadcast_tx.pc_conn_lost_events().map(|e| ());
                    let mut error_stream = tube_runtime_error
                        .merge(tube_fatal_stream)
                        .merge(tube_disconnected_stream)
                        .merge(emergency_stop_stream)
                        .merge(motor_fault_stream)
                        .merge(pc_conn_lost_stream);
                    let scan_id_clone = scan_id.clone();
                    let upper_cmd_tx2 = self.upper_cmd_tx.clone();
                    let buff = self.data_buff.clone();
                    let self_scan_state = self.scan_state.clone();

                    // clear buff before scan start
                    buff.lock().await.clear();

                    tokio::spawn(async move {
                        tokio::select! {
                            _ = ScanScheduler::do_scan(
                                req, upper_cmd_tx, event_broadcast_tx,
                                    row_scan_result_tx, scan_result_tx, pause_rx, stop_rx, resume_rx, state_tx, state_rx, state_clone, buff) => {
                                // enable keypad
                                *self_scan_state.lock().await = ScanState::Idle;
                                
                                let _ = upper_cmd_tx2.set_keypad_lock_unlock(false).await;
                                let _ = upper_cmd_tx2.set_x_ray_on_off(false).await;
                                let _ = upper_cmd_tx2.stop_acquisition().await;
                                let _ = state_tx2.send(ScanState::Idle);
                            },
                            // if fatal error happened during scan, need to stop scan
                            _ = error_stream.next() => {
                                *self_scan_state.lock().await = ScanState::Idle;
                                // enable keypad
                                let _ = upper_cmd_tx2.set_keypad_lock_unlock(false).await;

                                // stop move
                                let _ = upper_cmd_tx2.set_motor_speed(0.0, Direction::X, None).await;

                                // stop tube
                                let _ = upper_cmd_tx2.set_x_ray_on_off(false).await;

                                // stop detector
                                let _ = upper_cmd_tx2.stop_acquisition().await;

                                // scan state to idle
                                state_tx2.send(ScanState::Idle).unwrap();

                                // send scan result
                                scan_result_tx2.send(ScanResult{scan_id: scan_id_clone, code: -1}).unwrap();
                            }
                        }
                    });
                }
                GrpcRequest::PauseScan { resp_tx } => {
                    log::info!("get pause scan request");
                    self.pause_scan_tx.send(()).unwrap();
                    resp_tx.send(().into()).unwrap();
                }
                GrpcRequest::ResumeScan { resp_tx } => {
                    log::info!("get resume scan request");
                    self.resume_scan_tx.send(()).unwrap();
                    resp_tx.send(().into()).unwrap();
                }
                GrpcRequest::StopScan { resp_tx } => {
                    log::info!("get stop scan request");
                    self.stop_scan_tx.send(()).unwrap();
                    resp_tx.send(().into()).unwrap();
                }
                _ => {}
            }
        }

        Ok(())
    }

    async fn send_row_scan_result(
        tx: &broadcast::Sender<RowScanFinished>,
        result: Result<(), RpConnError>,
        scan_id: &str,
        index: usize,
    ) {
        match result {
            Ok(_) => {
                tx.send(RowScanFinished {
                    scan_id: scan_id.to_string(),
                    code: 0,
                    arm_start_pos: 0.0,
                    arm_end_pos: 0.0,
                    table_pos: 0.0,
                    desc: "row scan success".to_string(),
                    row_num: index as i32,
                })
                    .unwrap();
            }
            Err(e) => {
                tx.send(RowScanFinished {
                    scan_id: scan_id.to_string(),
                    code: -1,
                    arm_start_pos: 0.0,
                    arm_end_pos: 0.0,
                    table_pos: 0.0,
                    desc: e.msg,
                    row_num: index as i32,
                })
                    .unwrap();
            }
        }
    }

    fn create_scan_plan(row_scan_position: Vec<RowScanPosition>) -> Vec<RowScanPlan> {
        row_scan_position.iter().map(|v| v.into()).collect()
    }

    // fn create_scan_plan(
    //     init_x: f64,
    //     inti_y: f64,
    //     width: f64,
    //     length: f64,
    //     row_gap: f64,
    //     x_speed: f64,
    //     y_speed: f64,
    // ) -> Vec<RowScanPlan> {
    //     let mut plan: Vec<RowScanPlan> = Vec::new();
    //     let mut left_scan_length = length;
    //     let row_middle_x = init_x;
    //     let mut row_middle_y = inti_y;
    //     let mut index = 0;
    //     while left_scan_length > 0.0 {
    //         let sign = match index % 2 == 0 {
    //             true => -1.0,
    //             false => 1.0,
    //         };
    //         // first row scan is always from left to right(negative direction, left position is greater than the right one)
    //         // the positive direction of X is from right to left
    //         let x_start_pos = row_middle_x + width / 2.0 * (-sign);
    //         let x_end_pos = row_middle_x + width / 2.0 * (sign);
    //         let x_speed = x_speed.abs() * sign;
    //         let y_pos = row_middle_y;
    //         plan.push(RowScanPlan {
    //             x_start_pos,
    //             x_end_pos,
    //             x_speed,
    //             y_pos,
    //             y_speed,
    //         });
    //
    //         left_scan_length -= (DETECTOR_LENGTH - row_gap);
    //         row_middle_y += (DETECTOR_LENGTH - row_gap);
    //         index += 1;
    //     }
    //     plan
    // }

    async fn do_scan(
        req: StartScanReq,
        upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
        event_broadcast_tx: broadcast::Sender<HwResp>,
        row_scan_result_tx: broadcast::Sender<RowScanFinished>,
        scan_result_tx: broadcast::Sender<ScanResult>,
        mut pause_rx: broadcast::Receiver<()>,
        mut stop_rx: broadcast::Receiver<()>,
        mut resume_rx: broadcast::Receiver<()>,
        state_tx: broadcast::Sender<ScanState>,
        mut state_rx: broadcast::Receiver<ScanState>,
        state_clone: Arc<Mutex<ScanState>>,
        buff: Arc<Mutex<BytesMut>>,
    ) {
        tokio::join!(
            async move {
                while let Ok(s) = state_rx.recv().await {
                    let mut ss = state_clone.lock().await;
                    *ss = s;
                }
            },
            async move {
                log::info!("==== scan start ====");
                state_tx.send(ScanState::Scanning).unwrap();
                time::sleep(Duration::from_millis(50)).await;

                let width = req.scan_width;
                let length = req.scan_length;
                let voltage = req.tube_voltage;
                let current = req.tube_current;
                let scan_id = req.scan_id;
                let speed = req
                    .row_scan_positions
                    .first()
                    .map_or_else(|| 50.0, |v| v.x_speed);

                // prepare detectors
                // because detector can only acquire 2000 data at a time, to make sure the data acquire
                // won't finished earlier than scan, need to calculate the sum-time
                let pre_set_sum_time_ms = req.detector_sum_time as f64;
                let total_time_ms = width / speed * 1000.0;
                let mut ideal_count = (total_time_ms / pre_set_sum_time_ms).ceil() as u32 + 200;
                if ideal_count > 30000 {
                    ideal_count = 30000;
                    log::warn!("acquire count {} is more than 2000", ideal_count);
                }

                log::info!(
                    "prepare detector, count: {} ,sum-time:{}us, dead-time:{}us, high-voltage:{}v",
                    ideal_count,
                    pre_set_sum_time_ms * 1000.0,
                    1,
                    700
                );
                let bin_values = vec![
                    // detector::SetBinValue { value: 205, id: 0 },
                    // detector::SetBinValue { value: 350, id: 1 },
                    // detector::SetBinValue { value: 420, id: 2 },
                    // detector::SetBinValue { value: 580, id: 3 },
                    detector::SetBinValue { value: 180, id: 0 },
                    detector::SetBinValue { value: 340, id: 1 },
                    detector::SetBinValue { value: 420, id: 2 },
                    detector::SetBinValue { value: 580, id: 3 },
                    detector::SetBinValue { value: 0, id: 4 },
                ];
                let r = upper_cmd_tx
                    .prepare_detector(pre_set_sum_time_ms * 1000.0, 1.0, 700.0, bin_values)
                    .await;
                if r.is_err() {
                    log::error!(
                        "{}",
                        format!(
                            "failed start scan, prepare detector failed: {}",
                            r.err().unwrap()
                        )
                    );
                    scan_result_tx
                        .send(ScanResult {
                            scan_id,
                            code: -1001,
                        })
                        .unwrap();
                    return;
                }
                log::info!("prepare detector success");

                // create scan plans
                log::info!("creating scan plans...");
                log::info!("get x motor position");
                let curr_x_pos_result = upper_cmd_tx.get_motor_pos_speed(Direction::X).await;
                if curr_x_pos_result.is_err() {
                    scan_result_tx
                        .send(ScanResult {
                            scan_id,
                            code: -1002,
                        })
                        .unwrap();
                    return;
                }
                let curr_x_pos = curr_x_pos_result.unwrap().0;
                log::info!("get x motor position success: {}", curr_x_pos);

                log::info!("get y motor position");
                let curr_y_pos_result = upper_cmd_tx.get_motor_pos_speed(Direction::Y).await;
                if curr_y_pos_result.is_err() {
                    scan_result_tx
                        .send(ScanResult {
                            scan_id,
                            code: -1003,
                        })
                        .unwrap();
                    return;
                }
                let curr_y_pos = curr_y_pos_result.unwrap().0;
                log::info!("get y motor position success: {}", curr_y_pos);

                let plans = ScanScheduler::create_scan_plan(req.row_scan_positions);
                log::info!("++ scan plan created: {:?} ++", plans);

                // todo: handle detector 0x333 error event

                let mut scan_result_code = 0;
                // iterate over plans, every plan is a row scan
                let mut is_first_row = true;
                for (index, plan) in plans.iter().enumerate() {
                    log::info!("++ begin one row scan ++");
                    time::sleep(Duration::from_millis(5)).await;
                    // move and wait x to target position
                    if is_first_row {
                        log::info!("-- move x to scan start position: {} --", plan.x_start_pos);
                        let r1 = plan
                            .move_to_x_start(&upper_cmd_tx, &event_broadcast_tx)
                            .await;
                        if r1.is_err() {
                            log::error!("!!! move x to scan start position failed !!!");
                            ScanScheduler::send_row_scan_result(
                                &row_scan_result_tx,
                                r1,
                                &scan_id,
                                index,
                            )
                            .await;
                            scan_result_code = -1004;
                            break;
                        }
                        let t = upper_cmd_tx
                            .get_motor_pos_speed(Direction::X)
                            .await
                            .unwrap()
                            .0;
                        log::info!("-- current x position is: {} --", t);
                    }
                    is_first_row = false;

                    time::sleep(Duration::from_millis(5)).await;
                    // move and wait y to target position
                    let r2 = plan.move_to_y_pos(&upper_cmd_tx, &event_broadcast_tx).await;
                    if r2.is_err() {
                        ScanScheduler::send_row_scan_result(
                            &row_scan_result_tx,
                            r2,
                            &scan_id,
                            index,
                        )
                        .await;
                        scan_result_code = -1005;
                        break;
                    }

                    time::sleep(Duration::from_millis(5)).await;
                    // set tube voltage and current, tube exposure, turn on if it is off
                    log::info!("-- x-ray ON and wait tube-current stable --");
                    if let Err(e) = upper_cmd_tx
                        .x_ray_on_and_wait_stable(voltage, current)
                        .await
                    {
                        log::error!("!!! x-ray ON and wait failed: {} !!!", e);
                        ScanScheduler::send_row_scan_result(
                            &row_scan_result_tx,
                            Err(e),
                            &scan_id,
                            index,
                        )
                        .await;
                        scan_result_code = -1006;
                        break;
                    }

                    time::sleep(Duration::from_millis(5)).await;
                    // detector on
                    log::info!("-- set detector ON --");
                    if let Err(e) = upper_cmd_tx.set_detector_start(ideal_count).await {
                        log::info!("!!! set detector ON failed: {} !!!", e);
                        ScanScheduler::send_row_scan_result(
                            &row_scan_result_tx,
                            Err(e),
                            &scan_id,
                            index,
                        )
                        .await;
                        scan_result_code = -1007;
                        break;
                    }
                    let mut detector_done_event = event_broadcast_tx.detector_acquisition_done();

                    time::sleep(Duration::from_millis(5)).await;
                    // move to x end (the actual scan progress),
                    // need to stop this progress if stop event received
                    log::info!(
                        "-- move x motor to end position {}, scanning --",
                        plan.x_end_pos
                    );
                    tokio::select! {
                        v = plan.move_to_x_end(&upper_cmd_tx, &event_broadcast_tx) => {
                            if let Err(e) = v {
                                log::error!("!!! move x motor to end failed !!!");
                                ScanScheduler::send_row_scan_result(
                                    &row_scan_result_tx,
                                    Result::Err(e),
                                    &scan_id,
                                    index
                                ).await;
                                scan_result_code = -1008;
                                break;
                            }
                        },
                        _ = stop_rx.recv() => {
                            log::info!("** get stop scan signal, stop current scan **");
                            // stop x move
                            let _ = upper_cmd_tx.set_motor_speed(0.0, Direction::X, None).await;
                            // send row scan result
                            ScanScheduler::send_row_scan_result(
                                &row_scan_result_tx,
                                Err(RpConnError{code: -1, msg: "** row scan aborted by stop scan **".to_string()}),
                                &scan_id, index
                            )
                            .await;
                            break;
                        }
                    }
                    let t = upper_cmd_tx
                        .get_motor_pos_speed(Direction::X)
                        .await
                        .unwrap()
                        .0;
                    log::info!("-- current x position is: {} --", t);

                    // wait for detector finish
                    tokio::select! {
                        _ = detector_done_event.next() => {
                            log::info!("** detector acq done **");
                        }
                        _ = time::sleep(Duration::from_secs(5)) => {
                            scan_result_code = -1010;
                            log::error!("!!! wait for detector acq done timeout !!!");
                            break;
                        }
                    }

                    // detector off
                    // log::info!("set detector OFF");
                    // if let Err(e) = upper_cmd_tx.stop_acquisition().await {
                    //     log::error!("stop detector failed");
                    //     ScanScheduler::send_row_scan_result(
                    //         &row_scan_result_tx,
                    //         Result::Err(e),
                    //         &scan_id,
                    //     )
                    //     .await;
                    //     scan_result_code = -1009;
                    //     break;
                    // }

                    // send row scan finished event
                    time::sleep(Duration::from_millis(80)).await;
                    ScanScheduler::send_row_scan_result(
                        &row_scan_result_tx,
                        Result::Ok(()),
                        &scan_id,
                        index,
                    )
                    .await;
                    log::info!("== send row scan result ==");
                    log::info!("== left buff length: {} ==", buff.lock().await.len());
                    log::info!("==========================");
                    // clear cached scan data to make sure no last row data is used
                    buff.lock().await.clear();

                    // check if paused or stop, if stop, break scan; if pause, wait resume or stop
                    // if nothing got after 80ms, continue next scan
                    tokio::select! {
                        _ = pause_rx.recv() => {
                            log::info!("&& get pause scan signal, pause scan &&");
                            // stop tube exposure
                            if let Err(e) = upper_cmd_tx.set_x_ray_on_off(false).await {
                                log::error!("stop exposure failed: {e}");
                                scan_result_code = -2001;
                                break;
                            }
                            state_tx.send(ScanState::Paused).unwrap();
                            // when paused, wait for resume or stop event to continue
                            tokio::select! {
                                _ = resume_rx.recv() => {
                                    log::info!("&& get resume scan signal &&");
                                    state_tx.send(ScanState::Scanning).unwrap();
                                    continue;
                                },
                                _ = stop_rx.recv() => {
                                    log::info!("&& get stop scan signal &&");
                                    break;
                                }
                            }
                        },
                        _ = stop_rx.recv() => {
                            log::info!("&& get stop scan signal &&");
                            break;
                        },
                        _ = resume_rx.recv() => {
                            log::info!("&& get resume scan signal &&");
                            continue
                        },
                        _ = time::sleep(Duration::from_millis(80)) => {continue},
                    }
                }
                log::info!("all scan plan finished");
                // when all row scan plan finished (possible success or failed), send scan finished event
                // make sure tube and detector are turned off
                // (detector high voltage still exist, it will be remove when we shut down device)
                log::info!("set x-ray OFF");
                let _ = upper_cmd_tx.set_x_ray_on_off(false).await;
                time::sleep(Duration::from_millis(5)).await;

                log::info!("set detector stop acquisition");
                let _ = upper_cmd_tx.stop_acquisition().await;
                time::sleep(Duration::from_millis(5)).await;

                log::info!("enable keypad");
                let _ = upper_cmd_tx.set_keypad_lock_unlock(false).await;

                state_tx.send(ScanState::Idle).unwrap();
                time::sleep(Duration::from_millis(100)).await;
                scan_result_tx
                    .send(ScanResult {
                        code: scan_result_code,
                        scan_id,
                    })
                    .unwrap();
                log::info!("## send scan result: {} ##", scan_result_code);
            }
        );
    }
}

#[derive(Debug)]
struct RowScanPlan {
    x_start_pos: f64,
    x_end_pos: f64,
    x_speed: f64,
    y_pos: f64,
    y_speed: f64,
}

impl From<&RowScanPosition> for RowScanPlan {
    fn from(value: &RowScanPosition) -> Self {
        Self {
            x_start_pos: value.x_start_pos,
            x_end_pos: value.x_end_pos,
            x_speed: value.x_speed,
            y_pos: value.y_pos,
            y_speed: value.y_speed,
        }
    }
}

impl RowScanPlan {
    pub async fn move_to_x_start(
        &self,
        tx: &mpsc::Sender<UpperCmdMsg>,
        event: &broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError> {
        // todo: 限位条件判断
        // 全身扫描模式，X的扫描范围比较接近最大值，并且速度比较快，使用速度模式容易撞，改为使用位置模式
        let is_fullbody =
            self.x_speed >= 100.0 && (self.x_start_pos - self.x_end_pos).abs() >= 500.0;
        if is_fullbody {
            log::warn!("switch to position mode due to scan width is very large");
            let r = tx
                .move_x_motor_and_wait(self.x_start_pos, self.x_speed, event.clone())
                .await;
            return r;
        }
        // otherwise using speed mode as usual
        let current_pos = tx.get_motor_pos_speed(Direction::X).await.unwrap().0;
        let actual_speed = match current_pos < self.x_start_pos {
            true => self.x_speed.abs(),
            false => -self.x_speed.abs(),
        };
        tx.stable_speed_move_x_motor_and_wait(self.x_start_pos, actual_speed, event.clone())
            .await
        // tx.move_x_motor_and_wait(self.x_start_pos, self.x_speed, event.clone()).await
    }

    pub async fn move_to_x_end(
        &self,
        tx: &mpsc::Sender<UpperCmdMsg>,
        event: &broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError> {
        // 全身扫描模式，X的扫描范围比较接近最大值，并且速度比较快，使用速度模式容易撞，改为使用位置模式
        let is_fullbody =
            self.x_speed >= 130.0 && (self.x_start_pos - self.x_end_pos).abs() >= 500.0;
        if is_fullbody {
            log::warn!("switch to position mode due to scan width is very large");
            let r = tx
                .move_x_motor_and_wait(self.x_end_pos, self.x_speed, event.clone())
                .await;
            return r;
        }
        // otherwise using speed mode as usual
        let current_pos = tx.get_motor_pos_speed(Direction::X).await.unwrap().0;
        let actual_speed = match current_pos < self.x_end_pos {
            true => self.x_speed.abs(),
            false => -self.x_speed.abs(),
        };
        tx.stable_speed_move_x_motor_and_wait(self.x_end_pos, actual_speed, event.clone())
            .await
        // tx.move_x_motor_and_wait(self.x_end_pos, self.x_speed, event.clone()).await
    }

    pub async fn move_to_y_pos(
        &self,
        tx: &mpsc::Sender<UpperCmdMsg>,
        event: &broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError> {
        tx.move_y_motor_and_wait(self.y_pos, self.y_speed, event.clone())
            .await
    }
}

#[derive(Clone, Copy, Debug)]
pub enum ScanState {
    Idle,
    Scanning,
    Paused,
}

impl ToString for ScanState {
    fn to_string(&self) -> String {
        match self {
            ScanState::Idle => "idle".to_string(),
            ScanState::Scanning => "scanning".to_string(),
            ScanState::Paused => "paused".to_string(),
        }
    }
}

impl ScanState {
    pub fn is_scanning(&self) -> bool {
        !matches!(self, ScanState::Idle)
    }
}

#[derive(Clone, Copy, Debug)]
pub struct MotorResetState {
    pub arm_reset_ok: bool,
    pub table_reset_ok: bool,
}

#[async_trait]
impl AdvancedMotorOperations for mpsc::Sender<UpperCmdMsg> {
    async fn reset_x_motor_and_wait(&self, event: Sender<HwResp>) -> Result<(), RpConnError> {
        let mut reset_done_stream = event.get_x_reset_done_event();
        let mut unreachable_stream = event.get_x_position_unreachable_event();
        // let mut torque_too_high = event.get_x_torque_too_high_event();
        let mut disconnect = event.get_x_disconnect_event();
        let mut fault = event.get_x_fault_event();

        // self.set_motor_speed(speed, Direction::X, None).await?;
        self.motor_auto_reset(Direction::X).await?;
        tokio::select! {
            _ = reset_done_stream.next() => {
                Ok(())
            },
            _ = unreachable_stream.next() => {
                Err(RpConnError{code: -1, msg: "x position unreachable".to_string()})
            },
            // _ = torque_too_high.next() => {
            //     Err(RpConnError{code: -1, msg: "x torque too high".to_string()})
            // },
            _ = disconnect.next() => {
                Err(RpConnError{code: -1, msg: "x disconnected".to_string()})
            },
            _ = fault.next() => {
                Err(RpConnError{code: -1, msg: "x fault".to_string()})
            }
        }
    }

    async fn reset_y_motor_and_wait(&self, event: Sender<HwResp>) -> Result<(), RpConnError> {
        let mut reset_done_stream = event.get_y_reset_done_event();
        let mut unreachable_stream = event.get_y_position_unreachable_event();
        // let mut torque_too_high = event.get_x_torque_too_high_event();
        let mut disconnect = event.get_y_disconnect_event();
        let mut fault = event.get_y_fault_event();

        // self.set_motor_speed(speed, Direction::X, None).await?;
        self.motor_auto_reset(Direction::Y).await?;
        tokio::select! {
            _ = reset_done_stream.next() => {
                Ok(())
            },
            _ = unreachable_stream.next() => {
                Err(RpConnError{code: -1, msg: "y position unreachable".to_string()})
            },
            // _ = torque_too_high.next() => {
            //     Err(RpConnError{code: -1, msg: "x torque too high".to_string()})
            // },
            _ = disconnect.next() => {
                Err(RpConnError{code: -1, msg: "y disconnected".to_string()})
            },
            _ = fault.next() => {
                Err(RpConnError{code: -1, msg: "y fault".to_string()})
            }
        }
    }

    async fn move_x_motor_and_wait(
        &self,
        pos: f64,
        speed: f64,
        event: broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError> {
        let mut reached_stream = event.get_x_position_reached_event();
        let mut unreachable_stream = event.get_x_position_unreachable_event();
        // let mut torque_too_high = event.get_x_torque_too_high_event();
        let mut disconnect = event.get_x_disconnect_event();
        let mut fault = event.get_x_fault_event();

        // self.set_motor_speed(speed, Direction::X, None).await?;
        self.set_motor_position(pos, Direction::X).await?;
        tokio::select! {
            _ = reached_stream.next() => {
                Ok(())
            },
            _ = unreachable_stream.next() => {
                Err(RpConnError{code: -1, msg: "x position unreachable".to_string()})
            },
            // _ = torque_too_high.next() => {
            //     Err(RpConnError{code: -1, msg: "x torque too high".to_string()})
            // },
            _ = disconnect.next() => {
                Err(RpConnError{code: -1, msg: "x disconnected".to_string()})
            },
            _ = fault.next() => {
                Err(RpConnError{code: -1, msg: "x fault".to_string()})
            },
            _ = time::sleep(Duration::from_secs(8)) => {
                Err(RpConnError{code: -999, msg: "timeout".to_string()})
            }
        }
    }

    async fn move_y_motor_and_wait(
        &self,
        pos: f64,
        speed: f64,
        event: broadcast::Sender<HwResp>,
    ) -> Result<(), RpConnError> {
        let mut reached_stream = event.get_y_position_reached_event();
        let mut unreachable_stream = event.get_y_position_unreachable_event();
        // let mut torque_too_high = event.get_y_torque_too_high_event();
        let mut disconnect = event.get_y_disconnect_event();
        let mut fault = event.get_y_fault_event();

        // self.set_motor_speed(speed, Direction::Y, None).await?;
        self.set_motor_position(pos, Direction::Y).await?;

        tokio::select! {
            _ = reached_stream.next() => {
                Ok(())
            },
            _ = unreachable_stream.next() => {
                Err(RpConnError{code: -1, msg: "y position unreachable".to_string()})
            },
            // _ = torque_too_high.next() => {
            //     Err(RpConnError{code: -1, msg: "y torque too high".to_string()})
            // },
            _ = disconnect.next() => {
                Err(RpConnError{code: -1, msg: "y disconnected".to_string()})
            },
            _ = fault.next() => {
                Err(RpConnError{code: -1, msg: "y fault".to_string()})
            }
        }
    }

    async fn stable_speed_move_x_motor_and_wait(
        &self,
        pos: f64,
        speed: f64,
        event: Sender<HwResp>,
    ) -> Result<(), RpConnError> {
        let mut reached_stream = event.get_x_stable_speed_move_done_event();
        let mut unreachable_stream = event.get_x_position_unreachable_event();
        // let mut torque_too_high = event.get_x_torque_too_high_event();
        let mut disconnect = event.get_x_disconnect_event();
        let mut fault = event.get_x_fault_event();

        log::info!("stable speed x move: {}mm/s, target: {}mm", speed, pos);

        self.set_motor_speed(
            speed,
            Direction::X,
            Some(StableSpeedParam {
                limit_type: match speed > 0.0 {
                    true => motor::StableSpeedLimitType::Largest,
                    false => motor::StableSpeedLimitType::Smallest,
                },
                limit_value: pos,
            }),
        )
            .await?;
        tokio::select! {
            _ = reached_stream.next() => {
                Ok(())
            },
            _ = unreachable_stream.next() => {
                Err(RpConnError{code: -1, msg: "x position unreachable".to_string()})
            },
            // _ = torque_too_high.next() => {
            //     Err(RpConnError{code: -1, msg: "x torque too high".to_string()})
            // },
            _ = disconnect.next() => {
                Err(RpConnError{code: -1, msg: "x disconnected".to_string()})
            },
            _ = fault.next() => {
                Err(RpConnError{code: -1, msg: "x fault".to_string()})
            }
        }
    }

    async fn stable_speed_move_y_motor_and_wait(
        &self,
        pos: f64,
        speed: f64,
        event: Sender<HwResp>,
    ) -> Result<(), RpConnError> {
        let mut reached_stream = event.get_y_stable_speed_move_done_event();
        let mut unreachable_stream = event.get_y_position_unreachable_event();
        // let mut torque_too_high = event.get_y_torque_too_high_event();
        let mut disconnect = event.get_y_disconnect_event();
        let mut fault = event.get_y_fault_event();

        self.set_motor_speed(
            speed,
            Direction::Y,
            Some(StableSpeedParam {
                limit_type: match speed > 0.0 {
                    true => motor::StableSpeedLimitType::Largest,
                    false => motor::StableSpeedLimitType::Smallest,
                },
                limit_value: pos,
            }),
        )
            .await?;
        tokio::select! {
            _ = reached_stream.next() => {
                Ok(())
            },
            _ = unreachable_stream.next() => {
                Err(RpConnError{code: -1, msg: "y position unreachable".to_string()})
            },
            // _ = torque_too_high.next() => {
            //     Err(RpConnError{code: -1, msg: "y torque too high".to_string()})
            // },
            _ = disconnect.next() => {
                Err(RpConnError{code: -1, msg: "y disconnected".to_string()})
            },
            _ = fault.next() => {
                Err(RpConnError{code: -1, msg: "y fault".to_string()})
            }
        }
    }
}

#[async_trait]
impl AdvancedTubeOperations for mpsc::Sender<UpperCmdMsg> {
    async fn wait_tube_stable(
        &self,
        target_voltage: f64,
        target_current: f64,
    ) -> Result<(), RpConnError> {
        let check = async {
            loop {
                if let Ok(s) = self.get_tube_state().await {
                    log::info!(
                        "-- tube state, current: {}mA, voltage: {}kV --",
                        s.current,
                        s.voltage
                    );
                    let voltage_ok = (s.voltage - target_voltage).abs() < 0.5;
                    let current_ok = (s.current - target_current).abs() < 0.05;
                    if voltage_ok && current_ok {
                        return;
                    }
                }

                time::sleep(Duration::from_millis(100)).await;
            }
        };

        tokio::select! {
            _ = check => {Ok(())},
            _ = time::sleep(Duration::from_secs(2)) => {
                return Err(RpConnError{code: -601, msg: "wait tube reach target voltage and current timeout".to_string()})
            }
        }
    }

    async fn x_ray_on_and_wait_stable(
        &self,
        target_voltage: f64,
        target_current: f64,
    ) -> Result<(), RpConnError> {
        // check state first, if already satisfied, just return
        if let Ok(s) = self.get_tube_state().await {
            let voltage_ok = (s.voltage - target_voltage).abs() < 0.5;
            let current_ok = (s.current - target_current).abs() < 0.05;
            if voltage_ok && current_ok {
                return Ok(());
            }
        }

        self.set_tube_voltage_current(target_voltage, target_current)
            .await?;
        // must set x-ray on, then the current and voltage will increase, or nothing will happen
        self.set_x_ray_on_off(true).await?;
        self.wait_tube_stable(target_voltage, target_current).await
    }
}

#[async_trait]
impl AdvancedDetectorOperations for mpsc::Sender<UpperCmdMsg> {
    async fn prepare_detector(
        &self,
        sum_time: f64,
        dead_time: f64,
        high_voltage: f64,
        bin_values: Vec<detector::SetBinValue>,
    ) -> Result<(), RpConnError> {
        self.set_detector_sum_time(sum_time).await?;
        self.set_detector_dead_time(dead_time).await?;
        self.set_detector_high_voltage(high_voltage).await?;
        self.set_detector_enabled_bins(detector::SetEnabledBins {
            bin0: true,
            bin1: true,
            bin2: true,
            bin3: true,
            bin4: false,
        })
            .await?;
        for bin_value in bin_values {
            self.set_detector_bin_value(bin_value.id, bin_value.value)
                .await?;
        }

        Ok(())
    }
}
