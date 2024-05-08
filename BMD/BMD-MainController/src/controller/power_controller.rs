use async_trait::async_trait;
use tokio::sync::mpsc::Sender;
use tokio::sync::oneshot;
use tonic::{Request, Response, Status};
use crate::controller::bmd_control::{CmdResp, DevicePowerState, PowerControl};
use crate::controller::bmd_control::power_server::Power;
use crate::device::{DeviceComponent, GrpcRequest};

pub struct PowerController {
    tx: Sender<GrpcRequest>,
}

impl PowerController {
    pub fn new(tx: Sender<GrpcRequest>) -> Self {
        Self { tx }
    }
}

#[async_trait]
impl Power for PowerController {
    async fn get_device_power_state(&self, request: Request<()>) -> Result<Response<DevicePowerState>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::PowerState { resp_tx: tx })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_motor_power(&self, request: Request<PowerControl>) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::PowerControl {
                component: DeviceComponent::Motor,
                is_on: request.get_ref().is_on,
                resp_tx: tx,
            })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_keypad_power(&self, request: Request<PowerControl>) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::PowerControl {
                component: DeviceComponent::Keypad,
                is_on: request.get_ref().is_on,
                resp_tx: tx,
            })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_laser_power(&self, request: Request<PowerControl>) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::PowerControl {
                component: DeviceComponent::Laser,
                is_on: request.get_ref().is_on,
                resp_tx: tx,
            })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }

    async fn set_tube_power(&self, request: Request<PowerControl>) -> Result<Response<CmdResp>, Status> {
        let (tx, rx) = oneshot::channel();
        self.tx
            .send(GrpcRequest::PowerControl {
                component: DeviceComponent::Tube,
                is_on: request.get_ref().is_on,
                resp_tx: tx,
            })
            .await
            .unwrap();
        match rx.await {
            Ok(s) => Ok(Response::new(s)),
            Err(_) => Err(Status::deadline_exceeded("rx recv error")),
        }
    }
}