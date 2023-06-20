mod mock_table;
mod mock_arm;
mod mock_tube;
mod mock_beam;
mod mock_row_scan;

use std::pin::Pin;
use std::sync::{Arc};
use std::time::Duration;
use async_stream::stream;
use async_trait::async_trait;
use bytes::Bytes;
use futures_core::Stream;
use futures_util::pin_mut;
use tokio::select;
use tokio::sync::{Mutex, MutexGuard};
use tokio::sync::mpsc::{Sender, Receiver};
use tokio_stream::wrappers::ReceiverStream;
use crate::controller::bmd_control::{CancelScanReq, CmdResp, DeviceStatus, PauseScanReq, RawImageData, ScanResult, StartScanReq};
use crate::device::{CmdMsg};
use crate::device::mock_device::mock_arm::MockArm;
use crate::device::mock_device::mock_beam::MockBeam;
use crate::device::mock_device::mock_row_scan::MockRowScan;
use crate::device::mock_device::mock_table::MockTable;
use crate::device::mock_device::mock_tube::MockTube;
use crate::hw_comm::{DetectorControl, ReturnCode, ScanArmControl, RowScanControl, ScanTableControl, TubeControl, RowScanParam, BeamControl};

pub struct MockDevice {
    mock_table: Arc<Mutex<MockTable>>,
    mock_arm: Arc<Mutex<MockArm>>,
    mock_tube: Arc<Mutex<MockTube>>,
    mock_beam: Arc<Mutex<MockBeam>>,
    row_scan: Arc<Mutex<MockRowScan>>,
    detector_bin_threshold: [u16; 5],
    detector_bin_enable: [bool; 5],
    scan_id: Option<String>,
    is_scanning: bool,
    scan_result_tx: tokio::sync::broadcast::Sender<ScanResult>
    // sender: Sender<CmdMsg>,
    // recv: Receiver<CmdMsg>,
    // image_data_rx: Receiver<Bytes>,
    // row_scan_result_rx: Receiver<i32>,
}


impl MockDevice {
    pub fn new(image_data_tx: Sender<Bytes>, row_scan_result_tx: Sender<i32>, scan_result_tx: tokio::sync::broadcast::Sender<ScanResult>) -> Self {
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
            row_scan_result_tx
        )));
        let row_scan_clone = mock_row_scan.clone();
        tokio::spawn(async move {
           MockRowScan::serve(row_scan_clone, mock_scan_rx).await;
        });

        Self{
            mock_table,
            mock_arm,
            mock_tube,
            mock_beam,
            row_scan: mock_row_scan,
            detector_bin_threshold: [0,0,0,0,0],
            detector_bin_enable: [true, true, true, true, true],
            is_scanning: false,
            scan_id: Option::None,
            scan_result_tx,
            // sender,
            // recv,
            // image_data_rx,
            // row_scan_result_rx
        }
    }

    pub async fn serve(device: Arc<Mutex<MockDevice>>,
                       mut cmd_rx: Receiver<CmdMsg>,
                       mut image_rx: Receiver<Bytes>,
                       mut row_scan_result_rx: Receiver<i32>,
                        image_out_tx: tokio::sync::broadcast::Sender<Bytes>,
                        row_scan_result_out_tx: tokio::sync::broadcast::Sender<i32>,
    ) {
        let device2 = device.clone();
        let device3 = device.clone();
        let row_scan_result_inner_tx = row_scan_result_out_tx.clone();
        tokio::join!(
            async move {
                while let Some(msg) = cmd_rx.recv().await {
                    let table = device.lock().await.mock_table.clone();
                    let arm = device.lock().await.mock_arm.clone();
                    let tube = device.lock().await.mock_tube.clone();
                    let beam = device.lock().await.mock_beam.clone();
                    let row_scan = device.lock().await.row_scan.clone();
                    let dd = device.clone();
                    let _inner_row_scan_result = row_scan_result_inner_tx.clone();
                    let _inner_scan_result_tx = device.lock().await.scan_result_tx.clone();
                    match msg {
                        CmdMsg::TableMove {position, speed, resp_tx} => {
                            let code = table.lock().await.move_to(position).await;
                            resp_tx.send(CmdResp{code, desc: "".to_string()}).unwrap();
                        },
                        CmdMsg::TableStop{resp_tx} => {
                            let code = table.lock().await.stop().await;
                            resp_tx.send(CmdResp{code, desc: "".to_string()}).unwrap();
                        },
                        CmdMsg::ArmMove {position, speed, resp_tx} => {
                            let code = arm.lock().await.move_to(position).await;
                            resp_tx.send(CmdResp { code, desc: "".to_string() }).unwrap();
                        },
                        CmdMsg::ArmStop{resp_tx} => {
                            let code = arm.lock().await.stop().await;
                            resp_tx.send(CmdResp { code, desc: "".to_string() }).unwrap();
                        },
                        CmdMsg::TubeStartExp {voltage, current, resp_tx} => {
                            let code = tube.lock().await.start_exp(voltage, current);
                            resp_tx.send(CmdResp { code, desc: "".to_string() }).unwrap();
                        },
                        CmdMsg::TubeStopExp {resp_tx} => {
                            let code = tube.lock().await.stop_exp();
                            resp_tx.send(CmdResp { code, desc: "".to_string() }).unwrap();
                        },
                        CmdMsg::BeamOpen { resp_tx } => {
                            let code = beam.lock().await.open_beam().await;
                            resp_tx.send(CmdResp{code, desc: "".to_string()}).unwrap()
                        }
                        CmdMsg::BeamClose { resp_tx } => {
                            let code = beam.lock().await.close_beam().await;
                            resp_tx.send(CmdResp{code, desc: "".to_string()}).unwrap()
                        }
                        CmdMsg::StartScan { width, length, scan_id, voltage, current, resp_tx } => {
                            if device.lock().await.is_scanning {
                                resp_tx.send(CmdResp{code: -1, desc: "device is scanning already".to_string()}).unwrap();
                            }else {
                                resp_tx.send(CmdResp{code: 0, desc: "".to_string()}).unwrap();
                            }

                            device.lock().await.is_scanning = true;
                            device.lock().await.scan_id = Option::Some(scan_id.clone());

                            let mut rr = _inner_row_scan_result.subscribe();
                            tokio::spawn(async move {
                                let plans = create_scan_plan(length, width, voltage, current, table.lock().await.current_position());
                                let mut scan_result = ScanResult{scan_id, code: 0};
                                for plan in plans {
                                    // move to position
                                    table.lock().await.move_to(plan.table_position).await;
                                    // todo: wait table to the position

                                    // start row scan
                                    let code = row_scan.lock().await.start(plan.width, plan.voltage, plan.current).await;

                                    // wait for row scan finish
                                    let row_result = rr.recv().await;
                                }
                                // send scan result
                                _inner_scan_result_tx.send(scan_result).expect("send scan result failed");
                            });
                        }
                        CmdMsg::PauseScan { resp_tx } => {
                            let code = row_scan.lock().await.pause().await;
                            resp_tx.send(CmdResp{code, desc: "".to_string()}).unwrap();
                        }
                        CmdMsg::ResumeScan { resp_tx } => {
                            let code = row_scan.lock().await.resume().await;
                            resp_tx.send(CmdResp{code, desc: "".to_string()}).unwrap();
                        }
                        CmdMsg::StopScan { resp_tx } => {
                            let code = row_scan.lock().await.stop().await;
                            device.lock().await.is_scanning = false;
                            device.lock().await.scan_id = Option::None;
                            resp_tx.send(CmdResp{code, desc: "".to_string()}).unwrap();
                        }
                        CmdMsg::GetStatus {resp_tx} => {
                            resp_tx.send(dd.lock().await.get_status().await).unwrap();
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
                while let Some(result) = row_scan_result_rx.recv().await {
                    row_scan_result_out_tx.send(result).expect("send row scan result error");
                }
            },
        );


    }

    pub async fn get_status(&self) -> DeviceStatus{
        DeviceStatus{
            table_position: 0.0,
            table_speed: 0.0,
            arm_position: 0.0,
            arm_speed: 0.0,
            is_tube_on: false,
            is_beam_limiter_on: false,
            is_scanning: false,
            is_emergency_stop: false,
        }
    }
}

struct RowScanPlan{
    width: f32,
    voltage: f32,
    current: f32,
    table_position: f32
}

const DETECTOR_LENGTH: f32 = 6.4;

fn create_scan_plan(scan_length: f32, scan_width: f32, voltage: f32, current: f32, initial_table_position: f32) -> Vec<RowScanPlan> {
    let mut plan = Vec::new();
    let mut left_scan_length = scan_length;
    let mut table_position = initial_table_position;
    while left_scan_length > 0.0 {
        plan.push(RowScanPlan{width: scan_width, voltage, current, table_position});
        left_scan_length -= DETECTOR_LENGTH;
        let step = match left_scan_length > DETECTOR_LENGTH {
            true => {DETECTOR_LENGTH}
            false => {left_scan_length}
        };
        table_position += step;
    }

    plan
}