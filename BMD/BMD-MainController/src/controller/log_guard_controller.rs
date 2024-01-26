use crate::controller::bmd_control::log_server::Log;
use crate::controller::bmd_control::{CmdResp, FirmwareVersion, LogData, LogLevelSetting};
use crate::device::GrpcRequest;
use crate::hw_comm::bmd_frames::HwResp;
use async_trait::async_trait;
use bytes::Bytes;
use tokio::sync::{broadcast, mpsc, oneshot};
use tokio_stream::wrappers::BroadcastStream;
use tokio_stream::StreamExt;
use tonic::codegen::BoxStream;
use tonic::{Code, Request, Response, Status};

pub struct LogGuardController {
    cmd_tx: mpsc::Sender<GrpcRequest>,
    log_data_tx: broadcast::Sender<HwResp>,
}

impl LogGuardController {
    pub fn new(cmd_tx: mpsc::Sender<GrpcRequest>, log_data_tx: broadcast::Sender<HwResp>) -> Self {
        Self {
            cmd_tx,
            log_data_tx,
        }
    }
}

#[async_trait]
impl Log for LogGuardController {
    async fn get_version(&self, request: Request<()>) -> Result<Response<FirmwareVersion>, Status> {
        let (resp_tx, resp_rx) = oneshot::channel();
        if let Err(e) = self
            .cmd_tx
            .send(GrpcRequest::FirmwareVersion { resp_tx })
            .await
        {
            return Err(Status::new(Code::Cancelled, e.to_string()));
        }
        let r = resp_rx.await.unwrap();
        Ok(Response::new(FirmwareVersion {
            version: r.map_or_else(|e| Bytes::new().to_vec(), |v| v.to_vec()),
        }))
    }

    async fn set_log_level(
        &self,
        request: Request<LogLevelSetting>,
    ) -> Result<Response<CmdResp>, Status> {
        let r = request.get_ref().log_level.clone();
        let (resp_tx, resp_rx) = oneshot::channel();
        self.cmd_tx
            .send(GrpcRequest::LogControl { level: r, resp_tx })
            .await
            .unwrap();

        let resp = resp_rx.await.unwrap();
        Ok(Response::new(resp))
    }

    type ListenLogDataStream = BoxStream<LogData>;

    async fn listen_log_data(
        &self,
        request: Request<()>,
    ) -> Result<Response<Self::ListenLogDataStream>, Status> {
        println!("BmdServer::Log Streaming connected");
        let log_rx = self.log_data_tx.subscribe();
        let s = BroadcastStream::new(log_rx).map(|e| {
            Result::<_, Status>::Ok(LogData {
                data: e.unwrap().data.to_vec(),
            })
        });

        Ok(Response::new(Box::pin(s) as Self::ListenLogDataStream))
    }
}
