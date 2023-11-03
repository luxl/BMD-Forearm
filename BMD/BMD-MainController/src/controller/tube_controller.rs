use crate::controller::bmd_control::tube_server::Tube;
use crate::controller::bmd_control::{CmdResp, StartExposureReq, StopExposureReq};
use crate::device::GrpcRequest;
use async_trait::async_trait;
use tokio::sync::mpsc::Sender;
use tokio::sync::oneshot;
use tonic::{Request, Response, Status};

pub struct TubeController {
    tx: Sender<GrpcRequest>,
}

impl TubeController {
    pub fn new(tx: Sender<GrpcRequest>) -> Self {
        Self { tx }
    }
}

#[async_trait]
impl Tube for TubeController {
    async fn start_exposure(
        &self,
        request: Request<StartExposureReq>,
    ) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::TubeStartExp {
                voltage: request.get_ref().tube_voltage,
                current: request.get_ref().tube_current,
                resp_tx: tx,
            })
            .await
            .unwrap();
        let r = rx.await.unwrap();
        Ok(Response::new(r))
    }

    async fn stop_exposure(
        &self,
        request: Request<StopExposureReq>,
    ) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::TubeStopExp { resp_tx: tx })
            .await
            .unwrap();
        let r = rx.await.unwrap();
        Ok(Response::new(r))
    }
}
