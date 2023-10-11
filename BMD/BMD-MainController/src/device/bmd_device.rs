use crate::controller::bmd_control::{CancelScanReq, PauseScanReq, RawImageData, StartScanReq};
use crate::hw_comm::bmd_frames::{HwResp, ReqCmd, RpCodec};
use crate::hw_comm::rpmsg_comm::RpMsgCommunicator;
use crate::hw_comm::{
    DetectorControl, ReturnCode, RowScanControl, RowScanParam, ScanArmControl, ScanTableControl,
    TubeControl,
};
use async_trait::async_trait;
use futures::{SinkExt, StreamExt};
use futures_core::Stream;
use futures_util::AsyncReadExt;
use std::fmt::{Display, Formatter};
use std::pin::Pin;
use tokio::sync::{broadcast, mpsc, oneshot};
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

#[async_trait]
impl ScanTableControl for BmdDevice {
    async fn move_to(&mut self, position: f32) -> ReturnCode {
        todo!()
    }

    async fn stop(&mut self) -> ReturnCode {
        todo!()
    }
}

// #[async_trait]
// impl ScanArmControl for BmdDevice {
//     async fn move_to(&mut self, position: f32) -> ReturnCode {
//         todo!()
//     }
//
//     async fn stop(&mut self) -> ReturnCode {
//         todo!()
//     }
// }

#[async_trait]
impl TubeControl for BmdDevice {
    async fn exposure(&mut self, voltage: f32, current: f32) -> ReturnCode {
        todo!()
    }

    async fn stop_exp(&mut self) -> ReturnCode {
        todo!()
    }
}

#[async_trait]
impl DetectorControl for BmdDevice {
    async fn set_bin_threshold(&mut self, index: u8, threshold: u16) -> ReturnCode {
        todo!()
    }

    async fn set_bin_enable(&mut self, index: u8, enabled: bool) -> ReturnCode {
        todo!()
    }
}

#[async_trait]
impl RowScanControl for BmdDevice {
    async fn start_row_scan(&mut self, scan: RowScanParam) -> ReturnCode {
        todo!()
    }

    async fn pause_row_scan(&mut self) -> ReturnCode {
        todo!()
    }

    async fn resume_row_scan(&mut self) -> ReturnCode {
        todo!()
    }

    async fn cancel_row_scan(&mut self) -> ReturnCode {
        todo!()
    }

    async fn image_data(&self) -> Pin<Box<dyn Stream<Item = RawImageData>>> {
        todo!()
    }

    async fn row_scan_finished(&self) -> ReturnCode {
        todo!()
    }
}
