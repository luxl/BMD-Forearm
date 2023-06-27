use std::sync::{Arc};
use tokio::sync::mpsc::Sender;
use tokio::sync::Mutex;
use tonic::{Request, Response, Status};
use crate::controller::bmd_control::scan_table_server::ScanTable;
use crate::controller::bmd_control::{CmdResp, MoveScanTableReq, StopMoveScanTableReq, MoveScanArmReq};
use crate::controller::bmd_control::scan_arm_server::ScanArm;
use crate::device::CmdMsg;
use crate::hw_comm::{ScanArmControl, ScanTableControl};


#[derive(Debug)]
pub struct ScanTableController {
    tx: Sender<CmdMsg>
}

impl ScanTableController {
    pub fn new(tx: Sender<CmdMsg>) -> Self {
        Self{
            tx,
        }
    }
}

#[tonic::async_trait]
impl ScanTable for ScanTableController {
    async fn move_scan_table(&self, request: Request<MoveScanTableReq>) -> Result<Response<CmdResp>, Status> {
        let pos = request.get_ref().position;

        // send position to rtos
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx.send(CmdMsg::TableMove {position: pos, speed: 0.0, resp_tx}).await.unwrap();
        let r = resp_rx.await.unwrap();

        Ok(Response::new(r))
    }

    async fn stop_move_scan_table(&self, request: Request<StopMoveScanTableReq>) -> Result<Response<CmdResp>, Status> {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx.send(CmdMsg::TableStop {resp_tx}).await.unwrap();
        let r = resp_rx.await.unwrap();

        Ok(Response::new(r))
    }
}
