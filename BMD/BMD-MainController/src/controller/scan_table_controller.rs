use crate::controller::bmd_control::scan_arm_server::ScanArm;
use crate::controller::bmd_control::scan_table_server::ScanTable;
use crate::controller::bmd_control::{
    CmdResp, MoveScanArmReq, MoveScanTableReq, StopMoveScanTableReq,
};
use crate::device::GrpcRequest;
use crate::hw_comm::{ScanArmControl, ScanTableControl};
use std::sync::Arc;
use tokio::sync::mpsc::Sender;
use tokio::sync::Mutex;
use tonic::{Request, Response, Status};

#[derive(Debug)]
pub struct ScanTableController {
    tx: Sender<GrpcRequest>,
}

impl ScanTableController {
    pub fn new(tx: Sender<GrpcRequest>) -> Self {
        Self { tx }
    }
}

#[tonic::async_trait]
impl ScanTable for ScanTableController {
    async fn move_scan_table(
        &self,
        request: Request<MoveScanTableReq>,
    ) -> Result<Response<CmdResp>, Status> {
        let pos = request.get_ref().position;

        // send position to rtos
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(GrpcRequest::TableMove {
                position: pos,
                speed: 20.0,
                is_block: false,
                resp_tx,
            })
            .await
            .unwrap();
        let r = resp_rx.await.unwrap();

        Ok(Response::new(r))
    }

    async fn move_scan_table_and_wait(
        &self,
        request: Request<MoveScanTableReq>,
    ) -> Result<Response<CmdResp>, Status> {
        let pos = request.get_ref().position;

        // send position to rtos
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(GrpcRequest::TableMove {
                position: pos,
                speed: 20.0,
                is_block: true,
                resp_tx,
            })
            .await
            .unwrap();
        let r = resp_rx.await.unwrap();

        Ok(Response::new(r))
    }

    async fn stop_move_scan_table(
        &self,
        request: Request<StopMoveScanTableReq>,
    ) -> Result<Response<CmdResp>, Status> {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(GrpcRequest::TableStop { resp_tx })
            .await
            .unwrap();
        let r = resp_rx.await.unwrap();

        Ok(Response::new(r))
    }

    async fn reset_scan_table_and_wait(
        &self,
        request: Request<()>,
    ) -> Result<Response<CmdResp>, Status> {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(GrpcRequest::TableReset {
                is_block: true,
                resp_tx,
            })
            .await
            .unwrap();
        let r = resp_rx.await.unwrap();
        Ok(Response::new(r))
    }
}
