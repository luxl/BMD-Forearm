use std::net::SocketAddr;
use std::sync::Arc;
use tokio::sync::Mutex;
use tonic::transport::Server;
use crate::controller::bmd_control::scan_arm_server::ScanArmServer;
use crate::controller::bmd_control::scan_table_server::ScanTableServer;
use crate::controller::bmd_control::scanning_server::ScanningServer;
use crate::controller::scan_controller::ScanController;
use crate::controller::scan_table_controller::ScanTableController;
use crate::device::bmd_device::BmdDevice;
use crate::device::mock_device::MockDevice;

pub mod bmd_control {
    tonic::include_proto!("bmd_control");
}

pub mod scan_table_controller;
pub mod scan_controller;

pub async fn serve(addr: SocketAddr, is_mock: bool) -> Result<(), Box<dyn std::error::Error>> {
    let mut server = Server::builder();

    if is_mock {
        let device = MockDevice::new();
        let arc = Arc::new(Mutex::new(device));
        let arc2 = arc.clone();
        let table = ScanTableController::new(arc);
        let scan = ScanController::new(arc2);
        server
            .add_service(ScanTableServer::new(table))
            .add_service(ScanningServer::new(scan))
            .serve(addr).await?;
    }else {
        let device = BmdDevice::new();
    }

    Ok(())
}