use async_trait::async_trait;
use crate::hw_comm::{MotionControl, ReturnCode};

#[derive(Debug, Default)]
pub struct ScanTable{

}

#[async_trait]
impl MotionControl for ScanTable {
    async fn move_to(&mut self, position: f32) -> ReturnCode {
        todo!()
    }

    async fn stop(&mut self,) -> ReturnCode {
        todo!()
    }
}

pub struct ScanTableMock {

}