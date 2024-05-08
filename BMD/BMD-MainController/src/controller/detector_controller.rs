use crate::controller::bmd_control::detector_server::Detector;
use crate::controller::bmd_control::{CmdResp, DetectorBinEnable, DetectorBinValue, DetectorHighVoltage, DetectorParam, DetectorSetParam, DetectorStart, DetectorState};
use crate::device::GrpcRequest;
use async_trait::async_trait;
use tokio::sync::mpsc::Sender;
use tokio::sync::oneshot;
use tokio::sync::oneshot::error::RecvError;
use tonic::{Request, Response, Status};

pub struct DetectorController {
    tx: Sender<GrpcRequest>,
}

impl DetectorController {
    pub fn new(tx: Sender<GrpcRequest>) -> Self {
        Self { tx }
    }
}

#[async_trait]
impl Detector for DetectorController {
    async fn get_detector_state(
        &self,
        request: Request<()>,
    ) -> Result<Response<DetectorState>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::DetectorGetState { resp_tx: tx })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_detector_param(
        &self,
        request: Request<DetectorSetParam>,
    ) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::DetectorSetParam {
                sum_time: request.get_ref().sum_time,
                dead_time: request.get_ref().dead_time,
                high_voltage: request.get_ref().high_voltage,
                resp_tx: tx,
            })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn get_detector_param(
        &self,
        request: Request<()>,
    ) -> Result<Response<DetectorParam>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::DetectorGetParam { resp_tx: tx })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_detector_start(
        &self,
        request: Request<DetectorStart>,
    ) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::DetectorStart {
                count: request.get_ref().count,
                resp_tx: tx,
            })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_detector_stop(&self, request: Request<()>) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::DetectorStop { resp_tx: tx })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_detector_bin_enabled(
        &self,
        request: Request<DetectorBinEnable>,
    ) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::DetectorSetBinEnable {
                config: request.get_ref().clone(),
                resp_tx: tx,
            })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_detector_bin_value(
        &self,
        request: Request<DetectorBinValue>,
    ) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::DetectorSetBinValue {
                value: request.get_ref().clone(),
                resp_tx: tx,
            })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_detector_high_voltage(&self, request: Request<DetectorHighVoltage>) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::DetectorSetHighVoltage {
                voltage: request.get_ref().high_voltage,
                resp_tx: tx,
            })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn reset_detector(&self, request: Request<()>) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::DetectorReset { resp_tx: tx })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }
}
