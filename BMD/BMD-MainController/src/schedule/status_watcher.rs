use crate::controller::bmd_control::{device_status, DeviceStatus};
use crate::device::bmd_device::UpperCmdMsg;
use crate::device::GrpcRequest;
use crate::hw_comm::bmd_frames::detector::DetectorState;
use crate::hw_comm::bmd_frames::motor::{Direction, MotorState};
use crate::hw_comm::bmd_frames::tube::TubeState;
use crate::hw_comm::bmd_frames::{detector, motor, tube, HwResp, RpConnError};
use crate::hw_comm::{DetectorRawInstructions, MotorEvents, MotorRawInstructions, PowerEvents, TubeRawInstructions};
use crate::schedule::scan::ScanState;
use crate::schedule::self_check::{MachineState, SelfCheck};
use crate::schedule::{scan, self_check};
use log::Log;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::{broadcast, mpsc, Mutex};
use tokio::time;
use tokio_stream::StreamExt;

pub struct StatusWatcher {
    grpc_req_tx: mpsc::Sender<GrpcRequest>,
    grpc_req_rx: mpsc::Receiver<GrpcRequest>,
    status_tx: broadcast::Sender<DeviceStatus>, // better use watch?
    status_rx: broadcast::Receiver<DeviceStatus>,
    upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
    event_broadcast_tx: broadcast::Sender<HwResp>,
    scan_state_tx: broadcast::Sender<scan::ScanState>,
    motor_reset_state_tx: broadcast::Sender<scan::MotorResetState>,
    self_check_state_tx: broadcast::Sender<self_check::MachineState>,
    table_state: Arc<Mutex<Option<device_status::Motor>>>,
    arm_state: Arc<Mutex<Option<device_status::Motor>>>,
    tube_state: Arc<Mutex<Option<device_status::Tube>>>,
    scan_state: Arc<Mutex<Option<device_status::Scan>>>,
    motor_reset_state: Arc<Mutex<scan::MotorResetState>>,
    machine_state: Arc<Mutex<Option<device_status::Machine>>>,
    detector_state: Arc<Mutex<Option<device_status::Detector>>>,
}

impl StatusWatcher {
    pub fn new(
        upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
        event_broadcast_tx: broadcast::Sender<HwResp>,
        scan_state_tx: broadcast::Sender<scan::ScanState>,
        motor_reset_state_tx: broadcast::Sender<scan::MotorResetState>,
        self_check_state_tx: broadcast::Sender<self_check::MachineState>,
    ) -> Self {
        let (grpc_req_tx, grpc_req_rx) = mpsc::channel(8);
        let (status_tx, status_rx) = broadcast::channel(4);
        Self {
            grpc_req_tx,
            grpc_req_rx,
            status_tx,
            status_rx,
            upper_cmd_tx,
            event_broadcast_tx,
            scan_state_tx,
            motor_reset_state_tx,
            self_check_state_tx,
            table_state: Arc::new(Mutex::new(None)),
            arm_state: Arc::new(Mutex::new(None)),
            tube_state: Arc::new(Mutex::new(None)),
            scan_state: Arc::new(Mutex::new(Some(device_status::Scan {
                state: "idle".to_string(),
            }))),
            motor_reset_state: Arc::new(Mutex::new(scan::MotorResetState { arm_reset_ok: false, table_reset_ok: false })),
            machine_state: Arc::new(Mutex::new(Some(device_status::Machine {
                machine_state: "not-init".to_string(),
            }))),
            detector_state: Arc::new(Mutex::new(None)),
        }
    }

    pub fn get_grpc_req_tx(&self) -> mpsc::Sender<GrpcRequest> {
        self.grpc_req_tx.clone()
    }

    pub fn get_status_tx(&self) -> broadcast::Sender<DeviceStatus> {
        self.status_tx.clone()
    }

    pub async fn serve(mut self) {
        let machine_clone1 = self.machine_state.clone();
        let scan_clone1 = self.scan_state.clone();
        let arm_state = self.arm_state.clone();
        let table_state = self.table_state.clone();
        let tube_state = self.tube_state.clone();
        let detector_state = self.detector_state.clone();
        tokio::spawn(async move {
            while let Some(req) = self.grpc_req_rx.recv().await {
                if let GrpcRequest::GetStatus { resp_tx } = req {
                    resp_tx
                        .send(DeviceStatus {
                            machine: (*machine_clone1.lock().await).clone(),
                            arm: (*arm_state.lock().await).clone(),
                            table: (*table_state.lock().await).clone(),
                            tube: (*tube_state.lock().await).clone(),
                            scan: (scan_clone1.lock().await).clone(),
                            detector: (*detector_state.lock().await).clone(),
                        })
                        .unwrap();
                }
            }
        });

        // listen machine and scan state
        let machine_clone = self.machine_state.clone();
        let scan_clone = self.scan_state.clone();
        let motor_reset_state_clone = self.motor_reset_state.clone();
        let motor_reset_state_clone2 = self.motor_reset_state.clone();
        let motor_reset_state_clone3 = self.motor_reset_state.clone();
        let motor_reset_state_clone4 = self.motor_reset_state.clone();
        let motor_reset_state_clone5 = self.motor_reset_state.clone();


        let check_state_tx_clone = self.self_check_state_tx.clone();
        let mut arm_reset_done_event = self.event_broadcast_tx.get_x_reset_done_event();
        let mut table_reset_done_event = self.event_broadcast_tx.get_y_reset_done_event();

        let x_fault_event = self.event_broadcast_tx.get_x_fault_event().map(|e| ());
        let x_disconnect_event = self.event_broadcast_tx.get_x_disconnect_event().map(|e| ());
        let x_emergency_stop = self.event_broadcast_tx.emergency_stop_event().map(|e| ());

        let y_fault_event = self.event_broadcast_tx.get_y_fault_event().map(|e| ());
        let y_disconnect_event = self.event_broadcast_tx.get_y_disconnect_event().map(|e| ());
        let y_emergency_stop = self.event_broadcast_tx.emergency_stop_event().map(|e| ());
        let mut arm_error_stream = x_fault_event.merge(x_disconnect_event).merge(x_emergency_stop);
        let mut table_error_stream = y_fault_event.merge(y_disconnect_event).merge(y_emergency_stop);

        tokio::spawn(async move {
            tokio::join!(
                async move { while self.status_rx.recv().await.is_ok() {} },
                async move {
                    let mut check_state_rx = self.self_check_state_tx.subscribe();
                    while let Ok(s) = check_state_rx.recv().await {
                        *machine_clone.lock().await = Some(s.into());
                    }
                },
                async move {
                    let mut scan_state_rx = self.scan_state_tx.subscribe();
                    while let Ok(s) = scan_state_rx.recv().await {
                        *scan_clone.lock().await = Some(s.into());
                    }
                },
                async move {
                    let mut motor_reset_state_rx = self.motor_reset_state_tx.subscribe();
                    while let Ok(s) = motor_reset_state_rx.recv().await {
                        *motor_reset_state_clone.lock().await = s;
                    }
                },
                async move {
                    while let Some(_) = arm_reset_done_event.next().await {
                        (*motor_reset_state_clone2.lock().await).arm_reset_ok = true;
                    }
                },
                async move {
                    while let Some(_) = table_reset_done_event.next().await {
                        (*motor_reset_state_clone3.lock().await).table_reset_ok = true;
                    }
                },
                async move {
                    while let Some(_) = arm_error_stream.next().await {
                        (*motor_reset_state_clone4.lock().await).arm_reset_ok = false;
                    }
                },
                async move {
                    while let Some(_) = table_error_stream.next().await {
                        (*motor_reset_state_clone5.lock().await).table_reset_ok = false;
                    }
                },
            );
        });

        // get state and send every 100ms
        loop {
            let mut state_ok = true;
            let arm_state = self.upper_cmd_tx.get_motor_state(Direction::X).await;
            match arm_state {
                Ok(s) => {
                    let mut arm_state: device_status::Motor = s.into();
                    let arm_reset_state = *self.motor_reset_state.lock().await;
                    arm_state.is_reset_ok = arm_reset_state.arm_reset_ok;
                    *self.arm_state.lock().await = Some(arm_state);
                }
                Err(e) => {
                    state_ok = false;
                    log::warn!("get x motor state failed: {}", e);
                    *self.arm_state.lock().await = None;
                }
            }

            let table_state = self.upper_cmd_tx.get_motor_state(Direction::Y).await;
            match table_state {
                Ok(s) => {
                    let mut table_state: device_status::Motor = s.into();
                    let table_reset_state = *self.motor_reset_state.lock().await;
                    table_state.is_reset_ok = table_reset_state.table_reset_ok;
                    *self.table_state.lock().await = Some(table_state);
                }
                Err(e) => {
                    state_ok = false;
                    log::warn!("get y motor state failed: {}", e);
                    *self.table_state.lock().await = None;
                }
            }

            let tube_state = self.upper_cmd_tx.get_tube_state().await;
            match tube_state {
                Ok(s) => {
                    *self.tube_state.lock().await = Some(s.into());
                }
                Err(e) => {
                    state_ok = false;
                    log::warn!("get tube state failed: {}", e);
                    *self.tube_state.lock().await = None;
                }
            }

            let detector_state = self.upper_cmd_tx.get_detector_state().await;
            match detector_state {
                Ok(s) => {
                    *self.detector_state.lock().await = Some(s.into());
                }
                Err(e) => {
                    state_ok = false;
                    log::warn!("get detector state failed: {}", e);
                    *self.detector_state.lock().await = None;
                }
            }
            if state_ok {
                check_state_tx_clone.send(MachineState::Normal).unwrap();
            }

            self.status_tx
                .send(DeviceStatus {
                    machine: (*self.machine_state.lock().await).clone(),
                    arm: (*self.arm_state.lock().await).clone(),
                    table: (*self.table_state.lock().await).clone(),
                    tube: (*self.tube_state.lock().await).clone(),
                    scan: (*self.scan_state.lock().await).clone(),
                    detector: (*self.detector_state.lock().await).clone(),
                })
                .unwrap();

            time::sleep(Duration::from_millis(160)).await;
        }
    }
}

impl From<motor::MotorState> for device_status::Motor {
    fn from(value: motor::MotorState) -> Self {
        Self {
            state: value.state.to_string(),
            table_position: value.current_pos,
            table_speed: value.current_speed,
            is_reset_ok: false,
        }
    }
}

impl From<tube::TubeState> for device_status::Tube {
    fn from(value: TubeState) -> Self {
        Self {
            state: value.conn_state.to_string(),
            is_tube_on: value.xray_state.is_on(),
            tube_voltage: value.voltage,
            tube_current: value.current,
            temperature: value.oil_temp,
        }
    }
}

impl From<self_check::MachineState> for device_status::Machine {
    fn from(value: MachineState) -> Self {
        Self {
            machine_state: value.to_string(),
        }
    }
}

impl From<scan::ScanState> for device_status::Scan {
    fn from(value: ScanState) -> Self {
        Self {
            state: value.to_string(),
        }
    }
}

impl From<detector::DetectorState> for device_status::Detector {
    fn from(value: DetectorState) -> Self {
        Self {
            state: value.state.to_string(),
            pfb_temp: value.pfb_temp,
            pcm0_temp: value.pcm0_temp,
            pcm1_temp: value.pcm1_temp,
            high_voltage: value.high_vol,
        }
    }
}
