use std::net::SocketAddr;
use tonic::transport::Server;
use crate::controller::bmd_control::movement_server::MovementServer;
use crate::controller::movement::MovementController;

pub mod bmd_control {
    tonic::include_proto!("bmd_control");
}
pub mod movement;

pub async fn serve(addr: SocketAddr) -> Result<(), Box<dyn std::error::Error>> {
    let movement = MovementController::default();
    let x = Server::builder().add_service(MovementServer::new(movement)).serve(addr).await?;
    Ok(x)
}