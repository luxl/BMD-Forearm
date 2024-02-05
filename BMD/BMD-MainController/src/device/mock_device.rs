mod mock_arm;
mod mock_beam;
mod mock_row_scan;
mod mock_table;
mod mock_tube;

use crate::controller::bmd_control::{
    device_status, CancelScanReq, CmdResp, DeviceStatus, PauseScanReq, RawImageData,
    RowScanFinished, ScanResult, StartScanReq,
};
use crate::device::mock_device::mock_arm::MockArm;
use crate::device::mock_device::mock_beam::MockBeam;
use crate::device::mock_device::mock_row_scan::MockRowScan;
use crate::device::mock_device::mock_table::MockTable;
use crate::device::mock_device::mock_tube::MockTube;
use crate::device::{GrpcRequest, HwIdType};
use crate::hw_comm::{
    BeamControl, DetectorControl, ReturnCode, RowScanControl, RowScanParam, ScanArmControl,
    ScanTableControl, TubeControl,
};
use async_stream::stream;
use async_trait::async_trait;
use bytes::Bytes;
use futures_core::Stream;
use futures_util::pin_mut;
use std::future::Future;
use std::pin::Pin;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::mpsc::{Receiver, Sender};
use tokio::sync::{Mutex, MutexGuard};
use tokio::{select, time};
use tokio_stream::wrappers::ReceiverStream;

#[derive(Clone, Copy, Debug)]
pub enum ScanState {
    Idle,
    Scanning,
    Paused,
}

pub struct MockDevice {
    mock_table: Arc<Mutex<MockTable>>,
    mock_arm: Arc<Mutex<MockArm>>,
    mock_tube: Arc<Mutex<MockTube>>,
    mock_beam: Arc<Mutex<MockBeam>>,
    row_scan: Arc<Mutex<MockRowScan>>,
    detector_bin_threshold: [u16; 5],
    detector_bin_enable: [bool; 5],
    scan_id: Option<String>,
    is_pause: bool,
    state: ScanState,
    is_scanning: bool,
    is_emergency_stop: bool,
    scan_result_tx: tokio::sync::broadcast::Sender<ScanResult>, // sender: Sender<CmdMsg>,
                                                                // recv: Receiver<CmdMsg>,
                                                                // image_data_rx: Receiver<Bytes>,
                                                                // row_scan_result_rx: Receiver<i32>,
}

impl MockDevice {
    pub fn new(
        image_data_tx: Sender<Bytes>,
        row_scan_result_tx: Sender<i32>,
        scan_result_tx: tokio::sync::broadcast::Sender<ScanResult>,
    ) -> Self {
        // let (sender, recv) = tokio::sync::mpsc::channel(16);

        let (table_tx, table_rx) = tokio::sync::mpsc::channel(2);
        let mock_table = Arc::new(Mutex::new(MockTable::new(table_tx)));
        let table_clone = mock_table.clone();
        tokio::spawn(async move {
            MockTable::serve(table_clone, table_rx).await;
        });

        let (arm_tx, arm_rx) = tokio::sync::mpsc::channel(2);
        let mock_arm = Arc::new(Mutex::new(MockArm::new(arm_tx)));
        let arm_clone = mock_arm.clone();
        tokio::spawn(async move {
            MockArm::serve(arm_clone, arm_rx).await;
        });

        let mock_tube = Arc::new(Mutex::new(MockTube::new()));
        let mock_beam = Arc::new(Mutex::new(MockBeam::new()));

        let (mock_scan_tx, mock_scan_rx) = tokio::sync::mpsc::channel(4);
        // let (image_data_tx, image_data_rx) = tokio::sync::mpsc::channel(16);
        // let (row_scan_result_tx, row_scan_result_rx) = tokio::sync::mpsc::channel(4);
        let mock_row_scan = Arc::new(Mutex::new(MockRowScan::new(
            mock_arm.clone(),
            mock_tube.clone(),
            mock_beam.clone(),
            mock_scan_tx,
            image_data_tx,
            row_scan_result_tx,
        )));
        let row_scan_clone = mock_row_scan.clone();
        tokio::spawn(async move {
            MockRowScan::serve(row_scan_clone, mock_scan_rx).await;
        });

        Self {
            mock_table,
            mock_arm,
            mock_tube,
            mock_beam,
            row_scan: mock_row_scan,
            detector_bin_threshold: [0, 0, 0, 0, 0],
            detector_bin_enable: [true, true, true, true, true],
            is_pause: false,
            state: ScanState::Idle,
            is_scanning: false,
            is_emergency_stop: false,
            scan_id: Option::None,
            scan_result_tx,
            // sender,
            // recv,
            // image_data_rx,
            // row_scan_result_rx
        }
    }

    pub async fn serve(
        device: Arc<Mutex<MockDevice>>,
        mut cmd_rx: Receiver<GrpcRequest>,
        mut image_rx: Receiver<Bytes>,
        mut row_scan_result_rx: Receiver<i32>,
        image_out_tx: tokio::sync::broadcast::Sender<Bytes>,
        row_scan_result_out_tx: tokio::sync::broadcast::Sender<RowScanFinished>,
        device_status_tx: tokio::sync::broadcast::Sender<DeviceStatus>,
    ) {
        let device2 = device.clone();
        let device3 = device.clone();
        let row_scan_result_inner_tx = row_scan_result_out_tx.clone();
        tokio::join!(
            async move {
                while let Some(msg) = cmd_rx.recv().await {
                    let dd = device.clone();
                    let table = device.lock().await.mock_table.clone();
                    let arm = device.lock().await.mock_arm.clone();
                    let tube = device.lock().await.mock_tube.clone();
                    let beam = device.lock().await.mock_beam.clone();
                    let row_scan = device.lock().await.row_scan.clone();
                    let _inner_row_scan_result = row_scan_result_inner_tx.clone();
                    let _inner_scan_result_tx = device.lock().await.scan_result_tx.clone();
                    match msg {
                        GrpcRequest::HwId { id_type, resp_tx } => {
                            match id_type {
                                HwIdType::Linux => resp_tx
                                    .send(Ok(Bytes::from(vec![0xfc, 0x0f, 0xe7, 0x18, 0x5a, 0x99])))
                                    .unwrap(),
                                HwIdType::Fpga => resp_tx
                                    .send(Ok(Bytes::from(vec![
                                        0x00, 0x68, 0x54, 0x0A, 0x44, 0xC9, 0x68,
                                        0x5C,
                                        // 0x5C, 0x68, 0xC9, 0x44, 0x0A, 0x54, 0x68, 0x00,
                                    ])))
                                    .unwrap(),
                            };
                        }
                        GrpcRequest::TableMove {
                            position,
                            speed,
                            is_block,
                            resp_tx,
                        } => {
                            if is_block {
                                tokio::time::sleep(Duration::from_millis(2000)).await;
                                resp_tx
                                    .send(CmdResp {
                                        code: 0,
                                        desc: "".to_string(),
                                    })
                                    .unwrap();

                                continue;
                            }

                            let code = table.lock().await.move_to(position).await;
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap();
                        }
                        GrpcRequest::TableStop { resp_tx } => {
                            let code = table.lock().await.stop().await;
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap();
                        }
                        GrpcRequest::ArmMove {
                            position,
                            speed,
                            is_block,
                            resp_tx,
                        } => {
                            if is_block {
                                tokio::time::sleep(Duration::from_millis(2000)).await;
                                resp_tx
                                    .send(CmdResp {
                                        code: 0,
                                        desc: "".to_string(),
                                    })
                                    .unwrap();

                                continue;
                            }
                            let code = arm.lock().await.move_to(position).await;
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap();
                        }
                        GrpcRequest::ArmStop { resp_tx } => {
                            let code = arm.lock().await.stop().await;
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap();
                        }
                        GrpcRequest::TubeStartExp {
                            voltage,
                            current,
                            resp_tx,
                        } => {
                            let code = tube.lock().await.start_exp(voltage, current);
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap();
                        }
                        GrpcRequest::TubeStopExp { resp_tx } => {
                            let code = tube.lock().await.stop_exp();
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap();
                        }
                        GrpcRequest::BeamOpen { resp_tx } => {
                            let code = beam.lock().await.open_beam().await;
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap()
                        }
                        GrpcRequest::BeamClose { resp_tx } => {
                            let code = beam.lock().await.close_beam().await;
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap()
                        }
                        GrpcRequest::StartScan { req, resp_tx } => {
                            if device.lock().await.is_scanning {
                                resp_tx
                                    .send(CmdResp {
                                        code: -1,
                                        desc: "device is scanning already".to_string(),
                                    })
                                    .unwrap();
                                continue;
                            } else {
                                resp_tx
                                    .send(CmdResp {
                                        code: 0,
                                        desc: "".to_string(),
                                    })
                                    .unwrap();
                            }

                            info!("About to start a new scan: {}", req.scan_id);
                            tokio::time::sleep(Duration::from_millis(50)).await;

                            device.lock().await.is_scanning = true;
                            device.lock().await.scan_id = Option::Some(req.scan_id.clone());
                            let _inner_device = device.clone();

                            let mut rr = _inner_row_scan_result.subscribe();
                            tokio::spawn(async move {
                                let plans = create_scan_plan(
                                    req.scan_length,
                                    req.scan_width,
                                    req.tube_voltage,
                                    req.tube_current,
                                    table.lock().await.current_position(),
                                );
                                let mut scan_result = ScanResult {
                                    scan_id: req.scan_id.clone(),
                                    code: 0,
                                };
                                let tt = &_inner_row_scan_result;
                                for (index, plan) in plans.iter().enumerate() {
                                    info!("Start one row scan");
                                    // move to position
                                    table.lock().await.move_to(plan.table_position).await;
                                    // todo: wait table to the position
                                    info!("table moved to target position");
                                    // start row scan
                                    tokio::time::sleep(Duration::from_millis(10)).await; //can't start too fast, wait some time
                                    let (tx, rx) = tokio::sync::oneshot::channel();
                                    let code = row_scan
                                        .lock()
                                        .await
                                        .start(plan.width, plan.voltage, plan.current, tx)
                                        .await;
                                    info!("row scan started with code {}", code);

                                    // wait for row scan finish
                                    // let row_result = rr.recv().await;
                                    let row_result = rx.await.unwrap();

                                    // send row scan result to clients
                                    tt.send(RowScanFinished {
                                        scan_id: req.scan_id.clone(),
                                        code: row_result,
                                        desc: "".to_string(),
                                        arm_start_pos: 0.0,
                                        arm_end_pos: req.scan_width,
                                        table_pos: table.lock().await.current_position(),
                                        row_num: index as i32,
                                    })
                                    .unwrap();

                                    info!("One row scan finished");
                                    // check if paused or stopped after every row scan
                                    while dd.lock().await.is_pause {
                                        tokio::time::sleep(Duration::from_millis(10)).await;
                                    }
                                    if !dd.lock().await.is_scanning {
                                        // break loop, if stopped
                                        scan_result.code = -1;
                                        break;
                                    }
                                }
                                info!("Scan finished");
                                _inner_device.lock().await.is_scanning = false;
                                _inner_device.lock().await.scan_id = Option::None;
                                tube.lock().await.stop_exp();
                                beam.lock().await.close_beam().await;

                                tokio::time::sleep(Duration::from_millis(10)).await;
                                // send scan result
                                _inner_scan_result_tx
                                    .send(scan_result)
                                    .expect("send scan result failed");
                            });
                        }
                        GrpcRequest::PauseScan { resp_tx } => {
                            let code = row_scan.lock().await.pause().await;
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap();
                        }
                        GrpcRequest::ResumeScan { resp_tx } => {
                            let code = row_scan.lock().await.resume().await;
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap();
                        }
                        GrpcRequest::StopScan { resp_tx } => {
                            let code = row_scan.lock().await.stop().await;
                            device.lock().await.is_scanning = false;
                            device.lock().await.scan_id = Option::None;
                            resp_tx
                                .send(CmdResp {
                                    code,
                                    desc: "".to_string(),
                                })
                                .unwrap();
                        }
                        GrpcRequest::GetStatus { resp_tx } => {
                            let status = device.lock().await.get_status().await;
                            resp_tx.send(status).unwrap();
                        }
                        _ => {
                            log::warn!("ignore request in mock device");
                        }
                    }
                }
            },
            async move {
                while let Some(img) = image_rx.recv().await {
                    image_out_tx.send(img).expect("send img error");
                }
            },
            async move {
                loop {
                    let s = device2.lock().await.get_status().await;
                    device_status_tx.send(s).unwrap();
                    tokio::time::sleep(Duration::from_millis(100)).await;
                }
            } // async move {
              //     while let Some(result) = row_scan_result_rx.recv().await {
              //         let scan_id = device2.lock().await.scan_id.clone().unwrap_or("".to_string());
              //         // row_scan_result_out_tx.send(RowScanFinished{scan_id, code: result, desc: "".to_string()}).expect("send row scan result error");
              //     }
              // },
        );
    }

    pub async fn get_status(&self) -> DeviceStatus {
        let (voltage, current) = self.mock_tube.lock().await.voltage_and_current().await;
        let table = self.mock_table.lock().await;
        let arm = self.mock_arm.lock().await;
        let row_scan = self.row_scan.lock().await;

        let state = match row_scan.is_paused().await {
            true => "paused",
            _ => match self.is_scanning {
                true => "scanning",
                _ => "idle",
            },
        };

        DeviceStatus {
            // table_position: table.current_position(),
            // table_speed: table.current_speed(),
            // arm_position: arm.current_position(),
            // arm_speed: arm.current_speed(),
            // is_tube_on: self.mock_tube.lock().await.is_exp().await,
            // tube_voltage: voltage,
            // tube_current: current,
            // is_beam_limiter_on: self.mock_beam.lock().await.is_open().await,
            // is_scanning: self.is_scanning,
            machine: Some(device_status::Machine {
                machine_state: "normal".to_string(),
            }),
            arm: Some(device_status::Motor {
                state: "connected".to_string(),
                table_position: arm.current_position(),
                table_speed: arm.current_speed(),
            }),
            table: Some(device_status::Motor {
                state: "connected".to_string(),
                table_position: table.current_position(),
                table_speed: table.current_speed(),
            }),
            tube: Some(device_status::Tube {
                state: "ok".to_string(),
                is_tube_on: self.mock_tube.lock().await.is_exp().await,
                tube_voltage: voltage,
                tube_current: current,
                temperature: 55.5,
            }),
            scan: Some(device_status::Scan {
                state: state.to_string(),
            }),
            detector: Some(device_status::Detector {
                state: "idle".to_string(),
                pfb_temp: 23.5,
                pcm0_temp: 24.5,
                pcm1_temp: 25.5,
                high_voltage: 700.0,
            }),
        }
    }
}

struct RowScanPlan {
    width: f64,
    voltage: f64,
    current: f64,
    table_position: f64,
}

const DETECTOR_LENGTH: f64 = 64.0;

fn create_scan_plan(
    scan_length: f64,
    scan_width: f64,
    voltage: f64,
    current: f64,
    initial_table_position: f64,
) -> Vec<RowScanPlan> {
    let mut plan = Vec::new();
    let mut left_scan_length = scan_length;
    let mut table_position = initial_table_position;
    while left_scan_length > 0.0 {
        plan.push(RowScanPlan {
            width: scan_width,
            voltage,
            current,
            table_position,
        });
        left_scan_length -= DETECTOR_LENGTH;
        let step = match left_scan_length > DETECTOR_LENGTH {
            true => DETECTOR_LENGTH,
            false => left_scan_length,
        };
        table_position += step;
    }

    plan
}
