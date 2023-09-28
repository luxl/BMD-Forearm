use crate::controller::bmd_control::{CancelScanReq, PauseScanReq, RawImageData, StartScanReq};
use crate::hw_comm::bmd_frames::{ReqCmd, RpCodec};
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
use tokio::sync::{mpsc, oneshot};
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
    messenger: RpMsgCommunicator,
    scan_status: ScanStatus,
    is_emergency_stop: bool,
}

impl BmdDevice {
    pub fn new() -> Self {
        todo!()
    }

    pub async fn serve(dev: &str) -> anyhow::Result<()> {
        let port = RpMsgCommunicator::open(dev)?;
        let (mut writer, mut reader) = Framed::new(port, RpCodec).split::<ReqCmd>();
        // let (tx, mut rx) = mpsc::channel(16);
        tokio::try_join!(
            async move {
                while let Some(msg) = reader.next().await {}
                Result::<(), std::io::Error>::Ok(())
            },
            async move { Ok(()) }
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
