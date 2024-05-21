use crate::controller::bmd_control::detector_server::DetectorServer;
use crate::controller::bmd_control::device_id_server::DeviceIdServer;
use crate::controller::bmd_control::keypad_server::KeypadServer;
use crate::controller::bmd_control::log_server::LogServer;
use crate::controller::bmd_control::scan_arm_server::ScanArmServer;
use crate::controller::bmd_control::scan_table_server::ScanTableServer;
use crate::controller::bmd_control::scanning_server::ScanningServer;
use crate::controller::bmd_control::status_server::StatusServer;
use crate::controller::bmd_control::tube_server::TubeServer;
use crate::controller::detector_controller::DetectorController;
use crate::controller::device_status_controller::DeviceStatusController;
use crate::controller::hw_id_controller::HwIdController;
use crate::controller::keypad_controller::KeypadController;
use crate::controller::log_guard_controller::LogGuardController;
use crate::controller::scan_arm_controller::ScanArmController;
use crate::controller::scan_controller::ScanController;
use crate::controller::scan_table_controller::ScanTableController;
use crate::controller::tube_controller::TubeController;
use crate::device::bmd_device::{BmdDevice, CommandBridge, UpperCmdMsg};
use crate::device::mock_device::MockDevice;
use crate::device::GrpcRequest;
use crate::device::GrpcRequest::HwId;
use crate::hw_comm::bmd_frames::HwResp;
use crate::hw_comm::{RowScanControl, TubeRawInstructions, PC_CONN_LOST};
use crate::schedule::hw_id::HwIdQuery;
use crate::schedule::log_guard::LogGuard;
use crate::schedule::scan::ScanScheduler;
use crate::schedule::self_check::SelfCheck;
use crate::schedule::status_watcher::StatusWatcher;
use bytes::Bytes;
use std::net::SocketAddr;
use std::sync::Arc;
use tokio::join;
use tokio::sync::{broadcast, mpsc, Mutex};
use tonic::transport::Server;
use crate::controller::bmd_control::power_server::PowerServer;
use crate::controller::power_controller::PowerController;

pub mod bmd_control {
    tonic::include_proto!("bmd_control");
}

pub mod detector_controller;
mod device_status_controller;
mod hw_id_controller;
mod keypad_controller;
mod log_guard_controller;
mod scan_arm_controller;
pub mod scan_controller;
pub mod scan_table_controller;
pub mod tube_controller;
mod power_controller;

pub async fn serve(addr: SocketAddr, is_mock: bool) -> Result<(), Box<dyn std::error::Error>> {
    let mut server = Server::builder();

    if is_mock {
        let (cmd_tx, cmd_rx) = tokio::sync::mpsc::channel(8);
        let (image_data_tx, image_data_rx) = tokio::sync::mpsc::channel(8);
        let (row_scan_result_tx, row_scan_result_rx) = tokio::sync::mpsc::channel(1);
        let (scan_result_tx, mut scan_result_rx) = tokio::sync::broadcast::channel(1);
        let (image_out_tx, mut image_out_rx) = tokio::sync::broadcast::channel(8);
        let (row_scan_result_out_tx, mut row_scan_result_out_rx) =
            tokio::sync::broadcast::channel(8);
        let (device_status_tx, mut device_status_rx) = tokio::sync::broadcast::channel(8);
        let device_status_tx2 = device_status_tx.clone();
        let mut device = MockDevice::new(image_data_tx, row_scan_result_tx, scan_result_tx.clone());
        let tx_arm = cmd_tx.clone();
        let tx_table = cmd_tx.clone();
        let tx_status = cmd_tx.clone();
        let tx_scan = cmd_tx.clone();
        let scan_image_out_tx = image_out_tx.clone();
        let scan_row_result_out_tx = row_scan_result_out_tx.clone();
        // let (image_tx, image_rx) = tokio::sync::broadcast::channel(2);

        let dev_arc = Arc::new(Mutex::new(device));
        tokio::spawn(async move {
            {
                tokio::spawn(async move {
                    join!(
                        async move {
                            loop {
                                let _ = image_out_rx.recv().await;
                            }
                        },
                        async move {
                            loop {
                                let _ = row_scan_result_out_rx.recv().await;
                            }
                        },
                        async move {
                            loop {
                                let _ = scan_result_rx.recv().await;
                            }
                        },
                        async move {
                            loop {
                                let _ = device_status_rx.recv().await;
                            }
                        }
                    )
                });
            }
            MockDevice::serve(
                dev_arc,
                cmd_rx,
                image_data_rx,
                row_scan_result_rx,
                image_out_tx,
                row_scan_result_out_tx,
                device_status_tx2,
            )
                .await;
        });

        let (event_tx, mut event_rx) = broadcast::channel::<HwResp>(2);
        tokio::spawn(async move {
            while let Ok(v) = event_rx.recv().await {
                if v.id == PC_CONN_LOST {
                    log::warn!("lost connection to PC");
                }
            }
        });

        let status = DeviceStatusController::new(tx_status, device_status_tx, event_tx);
        let table = ScanTableController::new(tx_table);
        let arm = ScanArmController::new(tx_arm);
        let scan = ScanController::new(
            tx_scan,
            scan_image_out_tx,
            scan_row_result_out_tx,
            scan_result_tx,
        );
        let hw_id_controller = HwIdController::new(cmd_tx.clone());
        server
            .add_service(ScanTableServer::new(table))
            .add_service(ScanningServer::new(scan))
            .add_service(ScanArmServer::new(arm))
            .add_service(StatusServer::new(status))
            .add_service(DeviceIdServer::new(hw_id_controller))
            .serve(addr)
            .await?;
    } else {
        let device = BmdDevice::new("/dev/rpmsg0")?;
        let (tx, hw_resp_tx) = device.cmd_and_resp_channels();
        let bridge = CommandBridge::new(tx, hw_resp_tx);
        let cmd_tx = bridge.cmd_tx();
        let event_brd_tx = bridge.event_broadcast_tx();
        let data_brd_tx = bridge.data_broadcast_tx();
        let log_brd_tx = bridge.log_info_broadcast_tx();

        let scan_scheduler = ScanScheduler::new(cmd_tx.clone(), event_brd_tx.clone(), data_brd_tx);
        let grpc_tx = scan_scheduler.get_grpc_req_tx();
        let data_tx = scan_scheduler.get_scan_data_tx().await;
        let row_result_tx = scan_scheduler.get_row_scan_result_tx();
        let scan_result_tx = scan_scheduler.get_scan_result_tx();
        let scan_state_tx = scan_scheduler.get_scan_state_tx();
        let motor_state_tx = scan_scheduler.get_motor_reset_state_tx();

        let (log_grpc_tx, log_grpc_rx) = mpsc::channel::<GrpcRequest>(2);
        let mut log_guard = LogGuard::new(cmd_tx.clone(), log_brd_tx.clone(), log_grpc_rx);

        let (hw_id_grpc_tx, hw_id_grpc_rx) = mpsc::channel::<GrpcRequest>(2);
        let mut hw_id_query = HwIdQuery::new(hw_id_grpc_rx, "/dev/i2c-0".to_string());

        let self_checker = SelfCheck::new(cmd_tx.clone(), event_brd_tx.clone());
        let self_check_state_tx = self_checker.get_state_tx();
        let do_self_check_tx = self_checker.get_do_check_tx();

        let status_watcher = StatusWatcher::new(
            cmd_tx,
            event_brd_tx.clone(),
            scan_state_tx,
            motor_state_tx,
            self_check_state_tx,
        );
        let status_grpc_tx = status_watcher.get_grpc_req_tx();
        let status_tx = status_watcher.get_status_tx();

        let scan_controller =
            ScanController::new(grpc_tx.clone(), data_tx, row_result_tx, scan_result_tx);
        let arm_controller = ScanArmController::new(grpc_tx.clone());
        let table_controller = ScanTableController::new(grpc_tx.clone());
        let detector_controller = DetectorController::new(grpc_tx.clone());
        let tube_controller = TubeController::new(grpc_tx.clone());
        let power_controller = PowerController::new(grpc_tx.clone());

        let keypad_controller = KeypadController::new(grpc_tx);
        let status_controller =
            DeviceStatusController::new(status_grpc_tx, status_tx, event_brd_tx.clone());
        let log_controller = LogGuardController::new(log_grpc_tx, log_brd_tx);
        let hw_id_controller = HwIdController::new(hw_id_grpc_tx);

        let mut server = Server::builder();
        tokio::spawn(async move {
            self_checker.serve().await;
        });

        tokio::spawn(async move {
            status_watcher.serve().await;
            log::info!("status watcher exit");
        });

        tokio::spawn(async move {
            scan_scheduler.serve().await.unwrap();
        });

        tokio::spawn(async move {
            tokio::join!(
                async move {
                    bridge.serve().await.unwrap();
                },
                async move {
                    device.serve().await.unwrap();
                },
            )
        });

        tokio::spawn(async move {
            log_guard.serve().await.unwrap();
        });

        tokio::spawn(async move {
            hw_id_query.serve().await.unwrap();
        });

        // let status = DeviceStatusController::new(tx_status, device_status_tx);
        server
            .add_service(ScanningServer::new(scan_controller))
            .add_service(StatusServer::new(status_controller))
            .add_service(ScanArmServer::new(arm_controller))
            .add_service(ScanTableServer::new(table_controller))
            .add_service(TubeServer::new(tube_controller))
            .add_service(DetectorServer::new(detector_controller))
            .add_service(PowerServer::new(power_controller))
            .add_service(KeypadServer::new(keypad_controller))
            .add_service(LogServer::new(log_controller))
            .add_service(DeviceIdServer::new(hw_id_controller))
            .serve(addr)
            .await?;
    }

    Ok(())
}
