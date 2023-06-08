use async_trait::async_trait;
use crate::hw_comm::{ScanTableControl, ReturnCode};

#[derive(Debug, Default)]
pub struct ScanTableComm {

}

#[async_trait]
impl ScanTableControl for ScanTableComm {
    async fn move_to(&mut self, position: f32) -> ReturnCode {
        100
    }

    async fn stop(&mut self,) -> ReturnCode {
        200
    }
}