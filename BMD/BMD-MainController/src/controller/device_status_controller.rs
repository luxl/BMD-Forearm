use crate::controller::bmd_control::status_server::Status;
use crate::controller::bmd_control::DeviceStatus;
use crate::device::GrpcRequest;
use crate::hw_comm::bmd_frames::HwResp;
use crate::hw_comm::PC_CONN_LOST;
use async_trait::async_trait;
use futures_core::Stream;
use std::pin::Pin;
use std::sync::Arc;
use tokio::sync::broadcast;
use tokio::sync::mpsc::Sender;
use tokio_stream::wrappers::ReceiverStream;
use tonic::{Request, Response};

type StatusBroadcastSender = tokio::sync::broadcast::Sender<DeviceStatus>;

pub struct DeviceStatusController {
    tx: Sender<GrpcRequest>,
    status_tx: StatusBroadcastSender,
    event_tx: broadcast::Sender<HwResp>,
}

impl DeviceStatusController {
    pub fn new(
        tx: Sender<GrpcRequest>,
        status_tx: StatusBroadcastSender,
        event_tx: broadcast::Sender<HwResp>,
    ) -> Self {
        Self {
            tx,
            status_tx,
            event_tx,
        }
    }
}

#[async_trait]
impl Status for DeviceStatusController {
    async fn get_status(
        &self,
        request: Request<()>,
    ) -> Result<Response<DeviceStatus>, tonic::Status> {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(GrpcRequest::GetStatus { resp_tx })
            .await
            .unwrap();
        let r = resp_rx.await.unwrap();

        Ok(Response::new(r))
    }

    type ListenStatusStream =
        Pin<Box<dyn Stream<Item = Result<DeviceStatus, tonic::Status>> + Send>>;

    async fn listen_status(
        &self,
        request: Request<()>,
    ) -> Result<Response<Self::ListenStatusStream>, tonic::Status> {
        let mut device_status_rx = self.status_tx.subscribe();
        let (tx, rx) = tokio::sync::mpsc::channel(1);
        let event_tx_clone = self.event_tx.clone();
        tokio::spawn(async move {
            loop {
                let r = device_status_rx.recv().await.unwrap();
                match tx.send(Result::Ok(r)).await {
                    Ok(_) => {}
                    Err(_) => {
                        break;
                    }
                }
            }

            // lost connection to PC
            event_tx_clone.send(HwResp {
                id: PC_CONN_LOST,
                flag: 0x08,
                len: 0,
                data: Default::default(),
            })
        });

        let out_stream = ReceiverStream::new(rx);
        Ok(Response::new(Box::pin(out_stream)))
    }
}
