use async_trait::async_trait;

pub mod scan_table_comm;

pub type ReturnCode = i32;

#[async_trait]
pub trait MotionControl {
    async fn move_to(&mut self,position: f32) -> ReturnCode;
    async fn stop(&mut self,) -> ReturnCode;
}

#[async_trait]
pub trait TubeControl {
    async fn exposure(voltage: f32, current: f32) -> ReturnCode;
    async fn stop_exp() -> ReturnCode;
}

#[async_trait]
pub trait DetectorControl {
    async fn set_bin_threshold(index: u8, threshold: u16) -> ReturnCode;
    async fn set_bin_enable(index: u8, enabled: bool) -> ReturnCode;
}

