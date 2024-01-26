use bytes::Bytes;
use crate::device::bmd_device::UpperCmdMsg;
use crate::device::GrpcRequest;
use crate::hw_comm::bmd_frames::HwResp;
use crate::hw_comm::LogInstructions;
use tokio::sync::{broadcast, mpsc};

pub struct LogGuard {
    upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
    log_data_tx: broadcast::Sender<HwResp>,
    grpc_rx: mpsc::Receiver<GrpcRequest>,
}

impl LogGuard {
    pub fn new(
        upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
        log_data_tx: broadcast::Sender<HwResp>,
        grpc_rx: mpsc::Receiver<GrpcRequest>,
    ) -> Self {
        Self {
            upper_cmd_tx,
            log_data_tx,
            grpc_rx,
        }
    }

    pub async fn serve(&mut self) -> anyhow::Result<()> {
        while let Some(req) = self.grpc_rx.recv().await {
            match req {
                GrpcRequest::LogControl { level, resp_tx } => {
                    let code = match level.as_str() {
                        "debug" => 0,
                        "info" => 1,
                        "warning" => 2,
                        "error" => 3,
                        "off" => 4,
                        _ => 1,
                    };
                    let r = self.upper_cmd_tx.set_log_level(code).await;
                    match r {
                        Ok(_) => {
                            resp_tx.send(().into()).unwrap();
                        }
                        Err(e) => {
                            log::error!("set log level failed");
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::FirmwareVersion { resp_tx } => {
                    let r = self.upper_cmd_tx.get_firmware_version().await;
                    match r {
                        Ok(e) => {
                            resp_tx.send(Ok(Bytes::from(e.version))).unwrap();
                        }
                        Err(e) => {
                            log::error!("get firmware version failed");
                            resp_tx.send(Err(e)).unwrap();
                        }
                    }
                }
                _ => {
                    log::warn!(
                        "log_guard only receive log related request, you are in the wrong place!"
                    );
                }
            }
        }
        Ok(())
    }
}
