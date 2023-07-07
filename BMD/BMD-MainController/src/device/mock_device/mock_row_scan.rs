use std::ops::Add;
use std::sync::Arc;
use std::time::Duration;
use bytes::Bytes;
use tokio::sync::{Mutex};
use tokio::sync::mpsc::Receiver;
use tokio::sync::oneshot::Sender;
use tokio::time::sleep;
use crate::device::mock_device::mock_arm::MockArm;
use crate::device::mock_device::mock_beam::MockBeam;
use crate::device::mock_device::mock_tube::MockTube;

type MsgResp = tokio::sync::oneshot::Sender<i32>;

const DETECTOR_WIDTH: f32 = 4.0;

#[derive(Debug)]
pub enum MockRowScanMsg{
    Start{width: f32, voltage: f32, current: f32, result_tx: MsgResp},
    Pause{},
    Resume{},
    Stop{}
}

pub struct MockRowScan{
    mock_arm: Arc<Mutex<MockArm>>,
    mock_tube: Arc<Mutex<MockTube>>,
    mock_beam: Arc<Mutex<MockBeam>>,
    is_pause: bool,
    is_stop: bool,
    tx: tokio::sync::mpsc::Sender<MockRowScanMsg>,
    raw_image_data: tokio::sync::mpsc::Sender<Bytes>,
    row_scan_result: tokio::sync::mpsc::Sender<i32>,
}

impl MockRowScan {
    pub fn new(mock_arm: Arc<Mutex<MockArm>>,
               mock_tube: Arc<Mutex<MockTube>>,
               mock_beam: Arc<Mutex<MockBeam>>,
               tx: tokio::sync::mpsc::Sender<MockRowScanMsg>,
               raw_image_data: tokio::sync::mpsc::Sender<Bytes>,
               row_scan_result: tokio::sync::mpsc::Sender<i32>,
    ) -> Self{
        Self{
            mock_arm,
            mock_tube,
            mock_beam,
            is_pause: false,
            is_stop: true,
            tx,
            raw_image_data,
            row_scan_result
        }
    }

    pub async fn serve(scan: Arc<Mutex<MockRowScan>>, mut rx: Receiver<MockRowScanMsg>) {
        while let Some(msg) = rx.recv().await {
            match msg {
                MockRowScanMsg::Start { width, voltage, current , result_tx} => {
                    let tube = scan.lock().await.mock_tube.clone();
                    let arm = scan.lock().await.mock_arm.clone();
                    let beam = scan.lock().await.mock_beam.clone();
                    let image_tx = scan.lock().await.raw_image_data.clone();
                    let ss = scan.clone();
                    tokio::spawn(async move {
                        info!("aaa");
                        let r1 = tube.lock().await.start_exp(voltage, current);
                        if r1 != 0 {
                            ss.lock().await.row_scan_result.send(r1).await.unwrap();
                            return;
                        }
                        let r2 = beam.lock().await.open_beam().await;
                        if r2 != 0 {
                            ss.lock().await.row_scan_result.send(r2).await.unwrap();
                            return;
                        }

                        // scan start
                        ss.lock().await.is_stop = false;
                        ss.lock().await.is_pause = false;
                        let count = (width / DETECTOR_WIDTH).ceil() as i32;
                        let mut row_scan_code: i32 = 0;
                        for i in 0..count {
                            while ss.lock().await.is_pause {
                                if ss.lock().await.is_stop {
                                    break;
                                }
                                sleep(Duration::from_millis(10)).await;
                            }
                            if ss.lock().await.is_stop {
                                row_scan_code = -1;
                                break;
                            }

                            let data = Bytes::from(vec![i as u8;2000]);
                            let r = image_tx.send(data).await;
                            match r {
                                Ok(_) => {
                                    info!("sent row data cout {}", i+1);
                                }
                                Err(e) => {
                                    error!("send image error: {}", e);
                                }
                            }

                            sleep(Duration::from_millis(20)).await;
                        }
                        // row scan done, change state and send result
                        ss.lock().await.is_stop = true;
                        ss.lock().await.is_pause = false;
                        tokio::time::sleep(Duration::from_millis(10)).await;
                        result_tx.send(row_scan_code).unwrap();
                        // ss.lock().await.row_scan_result.send(row_scan_code).await.unwrap();
                        info!("bbb");
                    });
                }
                MockRowScanMsg::Pause { } => {
                    scan.lock().await.is_pause = true;
                }
                MockRowScanMsg::Resume { } => {
                    scan.lock().await.is_pause = false;
                }
                MockRowScanMsg::Stop { } => {
                    scan.lock().await.is_stop = true;
                }
            }
        }
    }

    pub async fn is_scanning(&self) -> bool {
        !self.is_stop
    }

    pub async fn start(&self, width: f32, voltage: f32, current: f32, result_tx: MsgResp) -> i32 {
        if self.is_scanning().await {
            return -1;
        }
        self.tx.send(MockRowScanMsg::Start {width, voltage, current, result_tx}).await.unwrap();
        0
    }

    pub async fn pause(&self) -> i32 {
        self.tx.send(MockRowScanMsg::Pause {}).await.unwrap();
        0
    }

    pub async fn resume(&self) -> i32 {
        self.tx.send(MockRowScanMsg::Resume {}).await.unwrap();
        0
    }

    pub async fn stop(&self) -> i32 {
        self.tx.send(MockRowScanMsg::Stop {}).await.unwrap();
        0
    }
}