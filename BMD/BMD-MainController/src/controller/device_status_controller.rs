use std::sync::Arc;
use async_trait::async_trait;
use tokio::sync::mpsc::Sender;
use tonic::{Request, Response};
use crate::controller::bmd_control::DeviceStatus;
use crate::controller::bmd_control::status_server::Status;
use crate::device::CmdMsg;


pub struct DeviceStatusController {
    tx: Sender<CmdMsg>
}

impl DeviceStatusController {
    pub fn new(tx: Sender<CmdMsg>) -> Self {
        Self{
            tx
        }
    }
}

#[async_trait]
impl Status for DeviceStatusController {
    async fn get_status(&self, request: Request<()>) -> Result<Response<DeviceStatus>, tonic::Status> {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx.send(CmdMsg::GetStatus {resp_tx}).await.unwrap();
        let r = resp_rx.await.unwrap();

        Ok(Response::new(r))
    }
}

