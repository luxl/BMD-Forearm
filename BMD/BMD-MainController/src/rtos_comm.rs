use async_trait::async_trait;

pub mod scan_table_comm;

pub type ReturnCode = i32;

#[async_trait]
pub trait MotionControl {
    async fn move_to(&self, position: f32) -> ReturnCode;
    async fn stop(&self) -> ReturnCode;
}

