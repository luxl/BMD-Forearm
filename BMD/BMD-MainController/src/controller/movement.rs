use tonic::{Request, Response, Status};
use crate::controller::bmd_control::movement_server::Movement;
use crate::controller::bmd_control::{CmdResp, MoveScanTableReq, StopMoveScanTableReq, MoveScanArmReq};

#[derive(Debug, Default)]
pub struct MovementController {

}

#[tonic::async_trait]
impl Movement for MovementController {
    async fn move_scan_table(&self, request: Request<MoveScanTableReq>) -> Result<Response<CmdResp>, Status> {
        println!("Get move scan table request: {:?}", request);
        let pos = request.get_ref().position;

        // send position to rtos
        let reply = CmdResp{
            code: 0,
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
