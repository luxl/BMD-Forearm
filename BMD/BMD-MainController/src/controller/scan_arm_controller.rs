use crate::controller::bmd_control::scan_arm_server::ScanArm;
use crate::controller::bmd_control::{CmdResp, MoveScanArmReq, StopMoveScanTableReq};
use crate::device::GrpcRequest;
use crate::hw_comm::{ReturnCode, ScanArmControl};
use async_trait::async_trait;
use tokio::sync::mpsc::Sender;
use tonic::{Request, Response, Status};

pub struct ScanArmController {
    tx: Sender<GrpcRequest>,
}

impl ScanArmController {
    pub fn new(tx: Sender<GrpcRequest>) -> Self {
        Self { tx }
    }
}

#[async_trait]
impl ScanArm for ScanArmController {
    async fn move_scan_arm(
        &self,
        request: Request<MoveScanArmReq>,
    ) -> Result<Response<CmdResp>, Status> {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(GrpcRequest::ArmMove {
                position: request.get_ref().position,
                speed: 20.0,
                is_block: false,
                resp_tx,
            })
            .await
            .unwrap();
        let resp = resp_rx.await.unwrap();

        Ok(Response::new(resp))
    }

    async fn move_scan_arm_and_wait(
        &self,
        request: Request<MoveScanArmReq>,
    ) -> Result<Response<CmdResp>, Status> {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(GrpcRequest::ArmMove {
                position: request.get_ref().position,
                speed: 20.0,
                is_block: true,
                resp_tx,
            })
            .await
            .unwrap();
        let resp = resp_rx.await.unwrap();

        Ok(Response::new(resp))
    }

    async fn stop_move_scan_arm(
        &self,
        request: Request<StopMoveScanTableReq>,
    ) -> Result<Response<CmdResp>, Status> {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(GrpcRequest::ArmStop { resp_tx })
            .await
            .unwrap();
        let resp = resp_rx.await.unwrap();

        Ok(Response::new(resp))
    }

    async fn reset_scan_arm_and_wait(
        &self,
        request: Request<()>,
    ) -> Result<Response<CmdResp>, Status> {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(GrpcRequest::ArmReset {
                is_block: true,
                resp_tx,
            })
            .await
            .unwrap();
        let resp = resp_rx.await.unwrap();

        Ok(Response::new(resp))
    }
}
