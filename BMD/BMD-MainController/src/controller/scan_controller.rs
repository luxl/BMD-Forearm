use std::pin::Pin;
use std::sync::Arc;
use async_trait::async_trait;
use tokio::sync::Mutex;
use tonic::{Request, Response, Status};
use tonic::codegen::futures_core::Stream;
use crate::controller::bmd_control::scanning_server::Scanning;
use crate::controller::bmd_control::{CancelScanReq, CmdResp, PauseScanReq, RawImageData, ResumeScanReq, RowScanFinished, ScanResult, StartScanReq};
use crate::hw_comm::ScanControl;

pub struct ScanController<T> {
    device: Arc<Mutex<T>>
}

impl <T> ScanController<T> {
    pub fn new(device: Arc<Mutex<T>>) -> Self {
        Self{
            device,
        }
    }
}

#[async_trait]
impl <T: ScanControl + Send + Sync + 'static> Scanning for ScanController<T> {
    async fn start_scan(&self, request: Request<StartScanReq>) -> Result<Response<CmdResp>, Status> {
        todo!()
    }

    async fn pause_scan(&self, request: Request<PauseScanReq>) -> Result<Response<CmdResp>, Status> {
        todo!()
    }

    async fn resume_scan(&self, request: Request<ResumeScanReq>) -> Result<Response<CmdResp>, Status> {
        todo!()
    }

    async fn cancel_scan(&self, request: Request<CancelScanReq>) -> Result<Response<CmdResp>, Status> {
        todo!()
    }

    type ImageDataStream = Pin<Box<dyn Stream<Item = Result<RawImageData, Status>> + Send>>;

    async fn image_data(&self, request: Request<()>) -> Result<Response<Self::ImageDataStream>, Status> {
        todo!()
    }

    type RowScanResultStream = Pin<Box<dyn Stream<Item = Result<RowScanFinished, Status>> + Send>>;

    async fn row_scan_result(&self, request: Request<()>) -> Result<Response<Self::RowScanResultStream>, Status> {
        todo!()
    }

    type ScanFinishedMessagesStream = Pin<Box<dyn Stream<Item = Result<ScanResult, Status>> + Send>>;

    async fn scan_finished_messages(&self, request: Request<()>) -> Result<Response<Self::ScanFinishedMessagesStream>, Status> {
        todo!()
    }
}