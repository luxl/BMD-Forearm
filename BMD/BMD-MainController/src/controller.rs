use std::net::SocketAddr;
use std::sync::Arc;
use tokio::sync::Mutex;
use tonic::transport::Server;
use crate::controller::bmd_control::movement_server::MovementServer;
use crate::controller::movement::MovementController;
use crate::hw_comm::scan_table_comm::ScanTable;

pub mod bmd_control {
    tonic::include_proto!("bmd_control");
}
pub mod movement;

pub async fn serve(addr: SocketAddr) -> Result<(), Box<dyn std::error::Error>> {
    let scanTable = ScanTable::default();
    let arc1 = Arc::new(Mutex::new(scanTable));
    let arc2 = arc1.clone();

    let movement = MovementController::new(arc1, arc2);
    let x = Server::builder().add_service(MovementServer::new(movement)).serve(addr).await?;
    Ok(x)
}