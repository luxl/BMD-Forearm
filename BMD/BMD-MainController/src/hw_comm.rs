use std::pin::Pin;
use async_trait::async_trait;
use futures_core::stream::Stream;
use futures_util::pin_mut;
use tokio::sync::mpsc::Sender;
use crate::controller::bmd_control::{CancelScanReq, PauseScanReq, RawImageData, StartScanReq};

pub mod rpmsg_comm;
mod bmd_frames;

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
pub trait BeamControl {
    async fn open_beam(&mut self) -> ReturnCode;
    async fn close_beam(&mut self) -> ReturnCode;
}

#[async_trait]
pub trait DetectorControl {
    async fn set_bin_threshold(&mut self, index: u8, threshold: u16) -> ReturnCode;
    async fn set_bin_enable(&mut self, index: u8, enabled: bool) -> ReturnCode;
}

pub struct RowScanParam {
    pub scan_width: f32,
    pub tube_voltage: f32,
    pub tube_current: f32,
}

#[async_trait]
pub trait RowScanControl {
    async fn start_row_scan(&mut self, scan: RowScanParam) -> ReturnCode;
    async fn pause_row_scan(&mut self) -> ReturnCode;
    async fn resume_row_scan(&mut self) -> ReturnCode;
    async fn cancel_row_scan(&mut self) -> ReturnCode;
    async fn image_data(&self) -> Pin<Box<dyn Stream<Item=RawImageData>>>;
    async fn row_scan_finished(&self) -> ReturnCode;
}