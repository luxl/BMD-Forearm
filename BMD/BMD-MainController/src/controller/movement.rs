use std::sync::{Arc};
use tokio::sync::Mutex;
use tonic::{Request, Response, Status};
use crate::controller::bmd_control::movement_server::Movement;
use crate::controller::bmd_control::{CmdResp, MoveScanTableReq, StopMoveScanTableReq, MoveScanArmReq};
use crate::hw_comm::MotionControl;
use crate::hw_comm::scan_table_comm::ScanTable;

#[derive(Debug, Default)]
pub struct MovementController<T> where T: MotionControl{
    table: Arc<Mutex<T>>,
    arm: Arc<Mutex<T>>,
}

impl <T: MotionControl> MovementController<T> {
    pub fn new(table: Arc<Mutex<T>>, arm: Arc<Mutex<T>>) -> Self {
        Self{
            table,
            arm,
        }
    }
}

#[tonic::async_trait]
impl <T: MotionControl + Send + Sync + 'static> Movement for MovementController<T> {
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

    async fn move_scan_arm(&self, request: Request<MoveScanArmReq>) -> Result<Response<CmdResp>, Status> {
        todo!()
    }

    async fn stop_move_scan_arm(&self, request: Request<StopMoveScanTableReq>) -> Result<Response<CmdResp>, Status> {
        todo!()
    }
}
