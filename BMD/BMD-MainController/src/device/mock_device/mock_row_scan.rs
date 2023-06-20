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
    Start{width: f32, voltage: f32, current: f32, resp_tx: MsgResp},
    Pause{resp_tx: MsgResp},
    Resume{resp_tx: MsgResp},
    Stop{resp_tx:MsgResp}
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
            is_stop: false,
            tx,
            raw_image_data,
            row_scan_result
        }
    }

    pub async fn serve(scan: Arc<Mutex<MockRowScan>>, mut rx: Receiver<MockRowScanMsg>) {
        while let Some(msg) = rx.recv().await {
            match msg {
                MockRowScanMsg::Start { width, voltage, current, resp_tx } => {
                    if scan.lock().await.is_scanning().await {
                        resp_tx.send(-1).unwrap();
                        return;
                    }
                    let tube = scan.lock().await.mock_tube.clone();
                    let arm = scan.lock().await.mock_arm.clone();
                    let beam = scan.lock().await.mock_beam.clone();
                    let image_tx = scan.lock().await.raw_image_data.clone();
                    let ss = scan.clone();
                    tokio::spawn(async move {
                        let r1 = tube.lock().await.start_exp(voltage, current);
                        if r1 != 0 {
                            resp_tx.send(r1).unwrap();
                            return;
                        }
                        let r2 = beam.lock().await.open_beam().await;
                        if r2 != 0 {
                            resp_tx.send(r2).unwrap();
                            return;
                        }
                        resp_tx.send(0).unwrap();

                        // scan start
                        let count = (width / DETECTOR_WIDTH).ceil() as i32;
                        for _ in 0..count {
                            while ss.lock().await.is_pause {
                                sleep(Duration::from_millis(20)).await;
                            }
                            if ss.lock().await.is_stop { break; }

                            let data = Bytes::from(vec![1,2,3,4,5]);
                            image_tx.send(data).await.unwrap();

                            sleep(Duration::from_millis(20)).await;
                        }
                        // row scan done, change state and send result
                        ss.lock().await.is_stop = true;
                        ss.lock().await.is_pause = false;
                        ss.lock().await.row_scan_result.send(0).await.unwrap();
                    });
                }
                MockRowScanMsg::Pause { resp_tx } => {
                    scan.lock().await.is_pause = true;
                    resp_tx.send(0).unwrap();
                }
                MockRowScanMsg::Resume { resp_tx } => {
                    scan.lock().await.is_pause = false;
                    resp_tx.send(0).unwrap();
                }
                MockRowScanMsg::Stop { resp_tx } => {
                    scan.lock().await.is_stop = true;
                    resp_tx.send(0).unwrap();
                }
            }
        }
    }

    pub async fn is_scanning(&self) -> bool {
        !self.is_stop
    }

    pub async fn start(&self, width: f32, voltage: f32, current: f32) -> i32 {
        let (tx, rx) = tokio::sync::oneshot::channel();
        self.tx.send(MockRowScanMsg::Start {width, voltage, current, resp_tx: tx}).await.unwrap();
        rx.await.unwrap()
    }

    pub async fn pause(&self) -> i32 {
        let (tx, rx) = tokio::sync::oneshot::channel();
        self.tx.send(MockRowScanMsg::Pause {resp_tx: tx}).await.unwrap();
        rx.await.unwrap()
    }

    pub async fn resume(&self) -> i32 {
        let (tx, rx) = tokio::sync::oneshot::channel();
        self.tx.send(MockRowScanMsg::Resume {resp_tx: tx}).await.unwrap();
        rx.await.unwrap()
    }

    pub async fn stop(&self) -> i32 {
        let (tx, rx) = tokio::sync::oneshot::channel();
        self.tx.send(MockRowScanMsg::Stop {resp_tx: tx}).await.unwrap();
        rx.await.unwrap()
    }
}