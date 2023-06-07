use std::sync::{Arc, Mutex};
use std::time::Duration;
use async_trait::async_trait;
use crate::controller::bmd_control::{CancelScanReq, PauseScanReq, RawImageData, StartScanReq};
use crate::hw_comm::{DetectorControl, ReturnCode, ScanArmControl, ScanControl, ScanTableControl, TubeControl};

const TABLE_SPEED: f32 = 10.0;
const ARM_SPEED: f32 = 5.0;

enum InternalMsg {
    Table{position: f32, speed: f32},
    Arm{position: f32, speed: f32},
}

pub struct MockDevice {
    table_position: f32,
    table_speed: f32,
    arm_position: f32,
    arm_speed: f32,
    is_tube_exp: bool,
    detector_bin_threshold: [u16; 5],
    detector_bin_enable: [bool; 5],
    sender: tokio::sync::mpsc::Sender<InternalMsg>,
    recv: tokio::sync::mpsc::Receiver<InternalMsg>
}

impl MockDevice {
    pub fn new() -> Self {
        let (sender, recv) = tokio::sync::mpsc::channel(16);
        Self{
            table_position: 0.0,
            table_speed: 0.0,
            arm_position: 0.0,
            arm_speed: 0.0,
            is_tube_exp: false,
            detector_bin_threshold: [0,0,0,0,0],
            detector_bin_enable: [true, true, true, true, true],
            sender,
            recv
        }
    }

    pub async fn serve(&mut self) {
        while let Some(msg) = self.recv.recv().await {
            match msg {
                InternalMsg::Table {position, speed} => {
                    if self.table_speed == 0.0 {
                        return;
                    }
                    self.table_position = position;
                } ,
                InternalMsg::Arm {position, speed} =>  self.arm_position = position
            }
        }
    }
}

#[async_trait]
impl ScanTableControl for MockDevice {
    async fn move_to(&mut self, position: f32) -> ReturnCode {
        self.table_speed = TABLE_SPEED;
        let sender = self.sender.clone();
        let mut current_position = self.table_position;

        tokio::spawn(async move {
            while current_position < position {
                current_position += TABLE_SPEED;
                if current_position > position {
                    current_position = position;
                }
                let _ = sender.send(InternalMsg::Table { position: current_position, speed: TABLE_SPEED }).await;
                tokio::time::sleep(Duration::from_millis(10)).await;
                ()
            }
        });

        return 0
    }

    async fn stop(&mut self) -> ReturnCode {
        self.table_speed = 0.0;
        return  0
    }
}

#[async_trait]
impl ScanArmControl for MockDevice {
    async fn move_to(&mut self, position: f32) -> ReturnCode {
        self.arm_speed = ARM_SPEED;
        let tx = self.sender.clone();
        let mut current_pos = self.arm_position;

        tokio::spawn(async move {
            while current_pos < position {
                current_pos += TABLE_SPEED;
                if current_pos > position {
                    current_pos = position;
                }
                let _ = tx.send(InternalMsg::Arm { position: current_pos, speed: TABLE_SPEED }).await;
                tokio::time::sleep(Duration::from_millis(10)).await;
                ()
            }
        });

        return 0
    }

    async fn stop(&mut self) -> ReturnCode {
        self.arm_speed = 0.0;
        return 0
    }
}

#[async_trait]
impl TubeControl for MockDevice {
    async fn exposure(&mut self, voltage: f32, current: f32) -> ReturnCode {
        todo!()
    }

    async fn stop_exp(&mut self) -> ReturnCode {
        todo!()
    }
}

#[async_trait]
impl DetectorControl for MockDevice {
    async fn set_bin_threshold(&mut self, index: u8, threshold: u16) -> ReturnCode {
        todo!()
    }

    async fn set_bin_enable(&mut self, index: u8, enabled: bool) -> ReturnCode {
        todo!()
    }
}

#[async_trait]
impl ScanControl for MockDevice {
    async fn start_scan(&mut self, scan: StartScanReq) -> ReturnCode {
        todo!()
    }

    async fn pause_scan(&mut self, param: PauseScanReq) -> ReturnCode {
        todo!()
    }

    async fn resume_scan(&mut self, param: PauseScanReq) -> ReturnCode {
        todo!()
    }

    async fn cancel_scan(&mut self, param: CancelScanReq) -> ReturnCode {
        todo!()
    }

    async fn image_data(&self) -> RawImageData {
        todo!()
    }
}