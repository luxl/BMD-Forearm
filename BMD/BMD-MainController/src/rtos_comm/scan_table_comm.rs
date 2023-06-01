use async_trait::async_trait;
use crate::rtos_comm::{MotionControl, ReturnCode};

pub struct ScanTable{

}

#[async_trait]
impl MotionControl for ScanTable {
    async fn move_to(&self, position: f32) -> ReturnCode {
        todo!()
    }

    async fn stop(&self) -> ReturnCode {
        todo!()
    }
}