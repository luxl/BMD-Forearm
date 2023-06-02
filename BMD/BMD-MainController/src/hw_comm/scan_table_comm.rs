use async_trait::async_trait;
use crate::hw_comm::{MotionControl, ReturnCode};

#[derive(Debug, Default)]
pub struct ScanTable{

}

#[async_trait]
impl MotionControl for ScanTable {
    async fn move_to(&mut self, position: f32) -> ReturnCode {
        100
    }

    async fn stop(&mut self,) -> ReturnCode {
        200
    }
}

pub struct ScanTableMock {

}