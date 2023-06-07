use std::sync::{Arc};
use tokio::sync::Mutex;
use tonic::{Request, Response, Status};
use crate::controller::bmd_control::scan_table_server::ScanTable;
use crate::controller::bmd_control::{CmdResp, MoveScanTableReq, StopMoveScanTableReq, MoveScanArmReq};
use crate::controller::bmd_control::scan_arm_server::ScanArm;
use crate::hw_comm::{ScanArmControl, ScanTableControl};


#[derive(Debug, Default)]
pub struct ScanTableController<T> {
    table: Arc<Mutex<T>>,
}

impl <T> ScanTableController<T> {
    pub fn new(table: Arc<Mutex<T>>) -> Self {
        Self{
            table,
        }
    }
}

#[tonic::async_trait]
impl <T: ScanTableControl + Send + Sync + 'static> ScanTable for ScanTableController<T> {
    async fn move_scan_table(&self, request: Request<MoveScanTableReq>) -> Result<Response<CmdResp>, Status> {
        println!("Get move scan table request: {:?}", request);
        let pos = request.get_ref().position;

        // send position to rtos
        let code = self.table.lock().await.move_to(request.get_ref().position).await;

        let reply = CmdResp{
            code,
            desc: "".to_string(),
        };

        Ok(Response::new(reply))
        // Err(Status::invalid_argument("lalala"))
    }

    async fn stop_move_scan_table(&self, request: Request<StopMoveScanTableReq>) -> Result<Response<CmdResp>, Status> {
        todo!()
    }
}
