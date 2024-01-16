use crate::device::mock_device::mock_arm::MockArm;
use crate::device::mock_device::mock_beam::MockBeam;
use crate::device::mock_device::mock_tube::MockTube;
use byteorder::{ByteOrder, LittleEndian};
use bytes::{Bytes, BytesMut};
use std::ops::Add;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::mpsc::Receiver;
use tokio::sync::oneshot::Sender;
use tokio::sync::Mutex;
use tokio::time;
use tokio::time::sleep;

type MsgResp = tokio::sync::oneshot::Sender<i32>;

const DETECTOR_WIDTH: f64 = 4.0;

#[derive(Debug)]
pub enum MockRowScanMsg {
    Start {
        width: f64,
        voltage: f64,
        current: f64,
        result_tx: MsgResp,
    },
    Pause {},
    Resume {},
    Stop {},
}

pub struct MockRowScan {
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
    pub fn new(
        mock_arm: Arc<Mutex<MockArm>>,
        mock_tube: Arc<Mutex<MockTube>>,
        mock_beam: Arc<Mutex<MockBeam>>,
        tx: tokio::sync::mpsc::Sender<MockRowScanMsg>,
        raw_image_data: tokio::sync::mpsc::Sender<Bytes>,
        row_scan_result: tokio::sync::mpsc::Sender<i32>,
    ) -> Self {
        Self {
            mock_arm,
            mock_tube,
            mock_beam,
            is_pause: false,
            is_stop: true,
            tx,
            raw_image_data,
            row_scan_result,
        }
    }

    pub async fn serve(scan: Arc<Mutex<MockRowScan>>, mut rx: Receiver<MockRowScanMsg>) {
        while let Some(msg) = rx.recv().await {
            match msg {
                MockRowScanMsg::Start {
                    width,
                    voltage,
                    current,
                    result_tx,
                } => {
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
                        info!("total count: {}", count);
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

                            let data_len = 1024;
                            let mut dd = BytesMut::zeroed(1024 + 32);
                            dd.fill((i + 1) as u8);
                            // println!("fill value {}", i + 1);
                            LittleEndian::write_u64(dd[..8].as_mut(), 128540);
                            LittleEndian::write_i32(dd[8..12].as_mut(), 18);
                            LittleEndian::write_i32(dd[12..16].as_mut(), 81);
                            LittleEndian::write_i32(dd[16..20].as_mut(), 5);
                            LittleEndian::write_u64(dd[20..28].as_mut(), 24680);
                            LittleEndian::write_u16(dd[28..30].as_mut(), 0x0F);
                            LittleEndian::write_u16(dd[30..32].as_mut(), data_len);

                            let r = image_tx.send(dd.freeze()).await;
                            match r {
                                Ok(_) => {
                                    // info!("sent row data cout {}", i + 1);
                                }
                                Err(e) => {
                                    error!("send image error: {}", e);
                                }
                            }

                            sleep(Duration::from_millis(10)).await;
                        }
                        // row scan done, change state and send result
                        ss.lock().await.is_stop = true;
                        ss.lock().await.is_pause = false;
                        // sleep(Duration::from_millis(2000)).await;
                        tokio::time::sleep(Duration::from_millis(50)).await;
                        result_tx.send(row_scan_code).unwrap();
                        // ss.lock().await.row_scan_result.send(row_scan_code).await.unwrap();
                        info!("bbb");
                    });
                }
                MockRowScanMsg::Pause {} => {
                    // time::sleep(Duration::from_millis(2000)).await;
                    scan.lock().await.is_pause = true;
                }
                MockRowScanMsg::Resume {} => {
                    scan.lock().await.is_pause = false;
                }
                MockRowScanMsg::Stop {} => {
                    scan.lock().await.is_stop = true;
                }
            }
        }
    }

    pub async fn is_scanning(&self) -> bool {
        !self.is_stop
    }

    pub async fn is_paused(&self) -> bool {
        self.is_pause
    }

    pub async fn start(&self, width: f64, voltage: f64, current: f64, result_tx: MsgResp) -> i32 {
        if self.is_scanning().await {
            return -1;
        }
        self.tx
            .send(MockRowScanMsg::Start {
                width,
                voltage,
                current,
                result_tx,
            })
            .await
            .unwrap();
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
