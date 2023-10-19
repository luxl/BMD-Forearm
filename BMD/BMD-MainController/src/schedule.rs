use crate::controller::bmd_control::CmdResp;
use crate::hw_comm::bmd_frames::RpConnError;

pub mod scan;
pub mod self_check;
pub mod shutdown;

impl From<()> for CmdResp {
    fn from(_value: ()) -> Self {
        Self {
            code: 0,
            desc: "success".to_string(),
        }
    }
}

impl From<RpConnError> for CmdResp {
    fn from(value: RpConnError) -> Self {
        Self{
            code: value.code,
            desc: value.msg,
        }
    }
}
