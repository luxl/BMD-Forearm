use crate::controller::bmd_control::device_id_server::DeviceId;
use crate::controller::bmd_control::DevId;
use crate::device::{GrpcRequest, HwIdType};
use crate::hw_comm::bmd_frames::RpConnError;
use async_trait::async_trait;
use bytes::Bytes;
use tokio::sync::{mpsc, oneshot};
use tonic::{Code, Request, Response, Status};

pub struct HwIdController {
    tx: mpsc::Sender<GrpcRequest>,
}

impl HwIdController {
    pub fn new(tx: mpsc::Sender<GrpcRequest>) -> Self {
        Self { tx }
    }
}

#[async_trait]
impl DeviceId for HwIdController {
    async fn get_main_control_dev_id(
        &self,
        request: Request<()>,
    ) -> Result<Response<DevId>, Status> {
        let (resp_tx, resp_rx) = oneshot::channel();
        if let Err(e) = self
            .tx
            .send(GrpcRequest::HwId {
                resp_tx,
                id_type: HwIdType::Linux,
            })
            .await
        {
            return Err(Status::new(Code::Unavailable, e.to_string()));
        }
        match resp_rx.await.unwrap() {
            Ok(r) => Ok(Response::new(DevId { id: r.to_vec() })),
            Err(e) => Err(Status::new(Code::Unavailable, e.to_string())),
        }
    }

    async fn get_fpga_dev_id(&self, _: Request<()>) -> Result<Response<DevId>, Status> {
        let (resp_tx, resp_rx) = oneshot::channel();
        if let Err(e) = self
            .tx
            .send(GrpcRequest::HwId {
                resp_tx,
                id_type: HwIdType::Fpga,
            })
            .await
        {
            return Err(Status::new(Code::Unavailable, e.to_string()));
        }
        match resp_rx.await.unwrap() {
            Ok(r) => Ok(Response::new(DevId { id: r.to_vec() })),
            Err(e) => Err(Status::new(Code::Unavailable, e.to_string())),
        }
    }
}
