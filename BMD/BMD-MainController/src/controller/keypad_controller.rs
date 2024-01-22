use crate::controller::bmd_control::keypad_server::Keypad;
use crate::controller::bmd_control::{CmdResp, LaserControl, LockKeypad};
use crate::device::GrpcRequest;
use async_trait::async_trait;
use tokio::sync::mpsc::Sender;
use tokio::sync::oneshot;
use tonic::{Request, Response, Status};

pub struct KeypadController {
    tx: Sender<GrpcRequest>,
}

impl KeypadController {
    pub fn new(tx: Sender<GrpcRequest>) -> Self {
        Self { tx }
    }
}

#[async_trait]
impl Keypad for KeypadController {
    async fn control_keypad_lock(
        &self,
        request: Request<LockKeypad>,
    ) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::KeypadLock {
                lock: request.get_ref().lock,
                resp_tx: tx,
            })
            .await
            .unwrap();

        let r = rx.await.unwrap();
        Ok(Response::new(r))
    }

    async fn control_laser(
        &self,
        request: Request<LaserControl>,
    ) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::LaserPower {
                on: request.get_ref().is_on,
                resp_tx: tx,
            })
            .await
            .unwrap();

        let r = rx.await.unwrap();
        Ok(Response::new(r))
    }
}
