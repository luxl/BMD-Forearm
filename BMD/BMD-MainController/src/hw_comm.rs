use async_trait::async_trait;
use crate::controller::bmd_control::{CancelScanReq, PauseScanReq, RawImageData, StartScanReq};

pub mod rpmsg_comm;

pub type ReturnCode = i32;

#[async_trait]
pub trait ScanTableControl {
    async fn move_to(&mut self,position: f32) -> ReturnCode;
    async fn stop(&mut self,) -> ReturnCode;
}

#[async_trait]
pub trait ScanArmControl {
    async fn move_to(&mut self,position: f32) -> ReturnCode;
    async fn stop(&mut self,) -> ReturnCode;
}

#[async_trait]
pub trait TubeControl {
    async fn exposure(&mut self, voltage: f32, current: f32) -> ReturnCode;
    async fn stop_exp(&mut self) -> ReturnCode;
}

#[async_trait]
pub trait DetectorControl {
    async fn set_bin_threshold(&mut self, index: u8, threshold: u16) -> ReturnCode;
    async fn set_bin_enable(&mut self, index: u8, enabled: bool) -> ReturnCode;
}

#[async_trait]
pub trait ScanControl {
    async fn start_scan(&mut self, scan: StartScanReq) -> ReturnCode;
    async fn pause_scan(&mut self, param: PauseScanReq) -> ReturnCode;
    async fn resume_scan(&mut self, param: PauseScanReq) -> ReturnCode;
    async fn cancel_scan(&mut self, param: CancelScanReq) -> ReturnCode;
    async fn image_data(&self) -> RawImageData;
}