use crate::hw_comm::bmd_frames::motor::{EventXFault, EventYFault};
use crate::hw_comm::bmd_frames::RespFlag::Ack;
use crate::hw_comm::CmdId;
use byteorder::{ByteOrder, LittleEndian};
use bytes::{Bytes, BytesMut};
use std::error::Error;
use std::fmt::{Display, Formatter};
use std::io::Read;
use tokio_util::codec::{Decoder, Encoder};

#[derive(Debug)]
pub struct RpConnError {
    pub code: i32,
    pub msg: String,
}

impl Display for RpConnError {
    fn fmt(&self, f: &mut Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.msg)
    }
}

impl std::error::Error for RpConnError {}

pub struct ReqCmd {
    pub id: crate::hw_comm::CmdId,
    pub payload: Option<Bytes>,
}

impl From<ReqCmd> for Bytes {
    fn from(value: ReqCmd) -> Self {
        // format: id(u32) + flag(u16, always equals zero) + len(u16, equals zero if no payload) + payload
        let mut x = BytesMut::new();
        x.resize(8, 0);
        LittleEndian::write_u32(x.as_mut(), value.id);
        if let Some(body) = value.payload {
            LittleEndian::write_u16(x[6..8].as_mut(), body.len() as u16);
            x.extend_from_slice(body.as_ref())
        }
        x.freeze()
    }
}

#[derive(Clone, Debug)]
pub struct HwResp {
    pub id: crate::hw_comm::CmdId,
    pub flag: u16,
    pub len: u16,
    pub data: Bytes,
}

impl Display for HwResp {
    fn fmt(&self, f: &mut Formatter<'_>) -> std::fmt::Result {
        write!(
            f,
            "resp: id-0x{:X}, flag-0x{:X}, len-{}, data-{:?}",
            self.id,
            self.flag,
            self.len,
            self.data.to_vec()
        )
    }
}

impl HwResp {
    pub fn validate_flag(&self, err_hint: &str) -> Result<(), RpConnError> {
        if let RespFlag::Err = self.flag.try_into()? {
            return Err(RpConnError {
                code: self.data[0] as i32,
                msg: format!("{}, code 0x{:X}", err_hint, self.data[0]),
            });
        }

        Ok(())
    }

    pub fn validate_payload_len(&self, expected_len: u16) -> Result<(), RpConnError> {
        if self.len < expected_len {
            return Err(RpConnError {
                code: -100,
                msg: format!(
                    "not enough response data length,expect {} bytes data, but got {} bytes",
                    expected_len, self.len
                ),
            });
        }

        Ok(())
    }
}

impl TryFrom<HwResp> for () {
    type Error = RpConnError;

    fn try_from(value: HwResp) -> Result<Self, Self::Error> {
        let resp_type: RespFlag = value.flag.try_into()?;
        let is_err = matches!(resp_type, RespFlag::Err);
        if is_err {
            return Err(RpConnError {
                code: -101,
                msg: format!(
                    "resp flag is error with value: 0x{:X}, cmd id: 0x{:X}",
                    value.flag, value.id
                )
                .to_string(),
            });
        }
        if value.len == 0 {
            return Ok(());
        }

        if !is_err && value.len >= 4 {
            let code = LittleEndian::read_u32(value.data[..4].as_ref());
            if code == 0 {
                return Ok(());
            }
            let err = match value.id {
                v if (crate::hw_comm::TUBE_PING..=0x2FF).contains(&v) => match code {
                    1 => RpConnError {
                        code: -201,
                        msg: "tube not connected".to_string(),
                    },
                    2 => RpConnError {
                        code: -202,
                        msg: "tube set param exceed max value".to_string(),
                    },
                    _ => RpConnError {
                        code: -299,
                        msg: "unknown error".to_string(),
                    },
                },
                v if (crate::hw_comm::DTR_PING..=0x3FF).contains(&v) => match code {
                    1 => RpConnError {
                        code: -301,
                        msg: "detector not connected".to_string(),
                    },
                    2 => RpConnError {
                        code: -302,
                        msg: "detector: wrong param or execute failed".to_string(),
                    },
                    3 => RpConnError {
                        code: -303,
                        msg: "detector: not allowed action under sum state".to_string(),
                    },
                    _ => RpConnError {
                        code: -399,
                        msg: "unknown error for detector".to_string(),
                    },
                },
                v if (crate::hw_comm::MOTOR_PING..=0x4FF).contains(&v) => match code {
                    1 => RpConnError {
                        code: -401,
                        msg: "X axial motor: not connected".to_string(),
                    },
                    2 => match v {
                        0x403 => RpConnError {
                            code: -502,
                            msg: "X axial motor: unable to execute".to_string(),
                        },
                        _ => RpConnError {
                            code: -502,
                            msg: "X axial motor: wrong param".to_string(),
                        },
                    },
                    3 => RpConnError {
                        code: -403,
                        msg: "X axial motor: unable to execute".to_string(),
                    },
                    4 => RpConnError {
                        code: -304,
                        msg: "X axial motor: target exceed max value".to_string(),
                    },
                    5 => RpConnError {
                        code: -304,
                        msg: "X axial motor: invalid extend cmd".to_string(),
                    },
                    _ => RpConnError {
                        code: -499,
                        msg: "X axial motor: unknown error".to_string(),
                    },
                },
                v if (0x500..=0x5FF).contains(&v) => match code {
                    1 => RpConnError {
                        code: -501,
                        msg: "Y axial motor: not connected".to_string(),
                    },
                    2 => match v {
                        0x503 => RpConnError {
                            code: -502,
                            msg: "Y axial motor: unable to execute".to_string(),
                        },
                        _ => RpConnError {
                            code: -502,
                            msg: "Y axial motor: wrong param".to_string(),
                        },
                    },
                    3 => RpConnError {
                        code: -503,
                        msg: "Y axial motor: unable to execute".to_string(),
                    },
                    _ => RpConnError {
                        code: -599,
                        msg: "Y axial motor: unknown error".to_string(),
                    },
                },
                crate::hw_comm::POWER_TUBE => match code {
                    1 => RpConnError {
                        code: -601,
                        msg: "tube power: unable to shutdown, voltage not fully released"
                            .to_string(),
                    },
                    _ => RpConnError {
                        code: -699,
                        msg: "tube power: unknown error".to_string(),
                    },
                },
                crate::hw_comm::POWER_MOTOR => match code {
                    1 => RpConnError {
                        code: -602,
                        msg: "motor power: unable to turn on under emergency stop".to_string(),
                    },
                    _ => RpConnError {
                        code: -698,
                        msg: "motor power: unknown error".to_string(),
                    },
                },
                _ => RpConnError {
                    code: -998,
                    msg: format!("unknown id 0x{:#X}", value.id),
                },
            };
            return Err(err);
        }

        Err(RpConnError {
            code: -999,
            msg: "this error should never appear, check your code".to_string(),
        })
    }
}

pub enum RespFlag {
    Ack,
    Err,
    StreamEnd,
    EventOrStream,
}

impl TryFrom<u16> for RespFlag {
    type Error = RpConnError;

    fn try_from(value: u16) -> Result<Self, Self::Error> {
        match value {
            0x01 => Ok(RespFlag::Ack),
            0x02 | 0x03 => Ok(RespFlag::Err),
            0x04 | 0x0C => Ok(RespFlag::StreamEnd),
            0x08 => Ok(RespFlag::EventOrStream),
            _ => Err(RpConnError {
                code: -110,
                msg: "unknown resp flag".to_string(),
            }),
        }
    }
}

pub enum CmdExecResult {
    Ok,
    Failed(String),
    Unknown,
}

impl TryFrom<HwResp> for CmdExecResult {
    type Error = RpConnError;

    fn try_from(value: HwResp) -> Result<Self, Self::Error> {
        value.validate_flag("command respond with error")?;
        value.validate_payload_len(4)?;

        let resp_type = value.id & 0xFF00;
        let code = LittleEndian::read_u32(value.data[..4].as_ref());

        let r = match resp_type {
            crate::hw_comm::TUBE_PING => match code {
                0 => CmdExecResult::Ok,
                1 => CmdExecResult::Failed(String::from("tube not connected")),
                2 => CmdExecResult::Failed(String::from("parameter exceeds maximum value")),
                _ => CmdExecResult::Unknown,
            },
            crate::hw_comm::DTR_PING => match code {
                0 => CmdExecResult::Ok,
                1 => CmdExecResult::Failed(String::from("detector not connected")),
                2 => CmdExecResult::Failed(String::from("wrong parameter")),
                3 => CmdExecResult::Failed(String::from("not allow to set param at this moment")),
                _ => CmdExecResult::Unknown,
            },
            _ => CmdExecResult::Unknown,
        };

        Ok(r)
    }
}

pub struct RpCodec;

impl Decoder for RpCodec {
    type Item = HwResp;
    type Error = std::io::Error;

    fn decode(&mut self, src: &mut BytesMut) -> Result<Option<Self::Item>, Self::Error> {
        src.reserve(1024);
        // println!("data buff length: {}", src.len());
        if src.len() < 8 {
            return Ok(None);
        }

        let len = LittleEndian::read_u16(src[6..8].as_ref());
        if src.len() < (8 + len) as usize {
            return Ok(None);
        }

        let x = HwResp {
            id: LittleEndian::read_u32(src.split_to(4).as_ref()),
            flag: LittleEndian::read_u16(src.split_to(2).as_ref()),
            len: LittleEndian::read_u16(src.split_to(2).as_ref()),
            data: src.split_to(len as usize).freeze(),
        };
        // println!("resp id 0x{:X}, flag: 0x{:X}, len: {}", x.id, x.flag, x.len);
        Ok(Some(x))
    }
}

impl<T> Encoder<T> for RpCodec
where
    T: Into<ReqCmd>,
{
    type Error = std::io::Error;

    fn encode(&mut self, item: T, dst: &mut BytesMut) -> Result<(), Self::Error> {
        let cmd: ReqCmd = item.into();
        let buf: Bytes = cmd.into();
        dst.extend_from_slice(buf.as_ref());

        Ok(())
    }
}

pub mod tube {
    use crate::hw_comm::bmd_frames::{CmdExecResult, HwResp, ReqCmd, RespFlag, RpConnError};
    use crate::hw_comm::{
        TUBE_EVENT_CONNECTED, TUBE_EVENT_ERROR, TUBE_EVENT_LOST_CONNECT, TUBE_EVENT_RUNNING_ERROR,
        TUBE_EVENT_UNABLE_CONNECT, TUBE_ON_OFF, TUBE_PARAM, TUBE_PING, TUBE_STATE,
        TUBE_VOL_CURRENT,
    };
    use byteorder::{ByteOrder, LittleEndian};
    use bytes::{Bytes, BytesMut};
    use std::fmt::Display;

    pub struct Ping;

    impl From<Ping> for ReqCmd {
        fn from(value: Ping) -> Self {
            Self {
                id: TUBE_PING,
                payload: None,
            }
        }
    }
    pub struct Pong;

    impl TryFrom<HwResp> for Pong {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("tube: ping failed")?;

            Ok(Self)
        }
    }

    /// 获取球管状态
    pub struct GetState {}

    impl From<GetState> for ReqCmd {
        fn from(value: GetState) -> Self {
            Self {
                id: TUBE_STATE,
                payload: None,
            }
        }
    }

    #[derive(Debug)]
    pub enum TubeConnectionState {
        NotConnected,
        HangUp,
        QueryingParam,
        Working,
        Unknown(u32),
    }

    impl From<u32> for TubeConnectionState {
        fn from(value: u32) -> Self {
            match value {
                0 => TubeConnectionState::NotConnected,
                1 => TubeConnectionState::HangUp,
                2 => TubeConnectionState::QueryingParam,
                3 => TubeConnectionState::Working,
                _ => TubeConnectionState::Unknown(value),
            }
        }
    }

    impl Display for TubeConnectionState {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            let str = match self {
                TubeConnectionState::NotConnected => "disconnected".to_string(),
                TubeConnectionState::HangUp => "hang_up".to_string(),
                TubeConnectionState::QueryingParam => "querying_param".to_string(),
                TubeConnectionState::Working => "ok".to_string(),
                TubeConnectionState::Unknown(u) => "unknown".to_string(),
            };
            write!(f, "{}", str)
        }
    }

    #[derive(Debug)]
    pub enum XRayState {
        ON,
        OFF,
    }

    impl XRayState {
        pub fn is_on(&self) -> bool {
            matches!(self, XRayState::ON)
        }
    }

    impl From<u32> for XRayState {
        fn from(value: u32) -> Self {
            match value {
                0 => XRayState::OFF,
                _ => XRayState::ON,
            }
        }
    }

    #[derive(Debug)]
    pub struct TubeState {
        pub conn_state: TubeConnectionState,
        pub voltage: f64,
        pub current: f64,
        pub oil_temp: f64,
        pub filament_current: u32,
        pub xray_state: XRayState,
    }

    impl TryFrom<HwResp> for TubeState {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("tube: get state failed")?;
            value.validate_payload_len(4 * 6)?;
            Ok(Self {
                conn_state: LittleEndian::read_u32(value.data[0..4].as_ref()).into(),
                voltage: LittleEndian::read_u32(value.data[4..8].as_ref()) as f64 / 100.0,
                current: LittleEndian::read_u32(value.data[8..12].as_ref()) as f64 / 1000.0,
                oil_temp: LittleEndian::read_u32(value.data[12..16].as_ref()) as f64 / 100.0,
                filament_current: LittleEndian::read_u32(value.data[16..20].as_ref()),
                xray_state: LittleEndian::read_u32(value.data[20..24].as_ref()).into(),
            })
        }
    }

    /// 读取球管参数
    pub struct GetTubeParam;

    impl From<GetTubeParam> for ReqCmd {
        fn from(value: GetTubeParam) -> Self {
            Self {
                id: TUBE_PARAM,
                payload: None,
            }
        }
    }

    pub struct TubeParam {
        pub max_voltage: f64, // kV
        pub max_current: f64, // mA
    }

    impl TryFrom<HwResp> for TubeParam {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("tube: get param failed")?;
            value.validate_payload_len(4 * 2)?;

            Ok(Self {
                max_voltage: (LittleEndian::read_u32(value.data[0..4].as_ref()) as f64 / 100.0),
                max_current: (LittleEndian::read_u32(value.data[4..8].as_ref()) as f64 / 1000.0),
            })
        }
    }

    /// 设置球管电流电压
    pub struct SetVoltageCurrent {
        pub voltage: f64, // kV
        pub current: f64, // mA
    }

    impl From<SetVoltageCurrent> for ReqCmd {
        fn from(value: SetVoltageCurrent) -> Self {
            let mut body = BytesMut::zeroed(4 * 2);
            LittleEndian::write_u32(
                body[0..4].as_mut(),
                ((value.voltage + 0.22) * 1000.0 / 10.0) as u32,
            );
            LittleEndian::write_u32(body[4..8].as_mut(), (value.current * 1000.0) as u32);

            Self {
                id: TUBE_VOL_CURRENT,
                payload: Some(body.freeze()),
            }
        }
    }

    /// 设置X射线开关
    pub struct SetXRaySwitch {
        pub is_open: bool,
    }

    impl From<SetXRaySwitch> for ReqCmd {
        fn from(value: SetXRaySwitch) -> Self {
            let mut body = BytesMut::zeroed(4);
            let state = match value.is_open {
                true => 1u32,
                false => 0u32,
            };
            LittleEndian::write_u32(body[0..4].as_mut(), state);

            Self {
                id: TUBE_ON_OFF,
                payload: Some(body.freeze()),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventTubeConnected;

    impl TryFrom<HwResp> for EventTubeConnected {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id {
                TUBE_EVENT_CONNECTED => Ok(EventTubeConnected),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a tube connected event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventUnableConnect;
    impl TryFrom<HwResp> for EventUnableConnect {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id {
                TUBE_EVENT_UNABLE_CONNECT => Ok(EventUnableConnect),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a unable to reconnect tube event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventConnLost;
    impl TryFrom<HwResp> for EventConnLost {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id {
                TUBE_EVENT_LOST_CONNECT => Ok(EventConnLost),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a tube conn lost event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventRuntimeError;
    impl TryFrom<HwResp> for EventRuntimeError {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id {
                TUBE_EVENT_RUNNING_ERROR => Ok(EventRuntimeError),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a runtime error event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventTubeErr {
        pub err_code: u32,
        // pub arc: bool,
        // pub over_temp: bool,
        // pub over_voltage: bool,
        // pub under_voltage: bool,
        // pub over_current: bool,
        // pub under_current: bool,
        // pub watchdog_timeout: bool,
        // pub open_inter_lock: bool,
    }

    impl From<u32> for EventTubeErr {
        fn from(value: u32) -> Self {
            Self {
                err_code: value,
                // arc: (value & 0x01) == 1,
                // over_temp: value & 0x02 == 0x02,
                // over_voltage: value & 0x04 == 0x04,
                // under_voltage: value & 0x08 == 0x08,
                // over_current: value & 0x010 == 0x010,
                // under_current: value & 0x20 == 0x20,
                // watchdog_timeout: value & 0x40 == 0x40,
                // open_inter_lock: value & 0x80 == 0x80,
            }
        }
    }
    impl TryFrom<HwResp> for EventTubeErr {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id {
                TUBE_EVENT_RUNNING_ERROR => {
                    Ok(LittleEndian::read_u32(value.data[..4].as_ref()).into())
                }
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a tube error event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug, Copy, Clone)]
    pub enum TubeError {
        HangUp,
        Disconnected,
        ExecFailed,
        OtherError(u32),
    }

    impl From<EventUnableConnect> for TubeError {
        fn from(value: EventUnableConnect) -> Self {
            Self::HangUp
        }
    }

    impl From<EventConnLost> for TubeError {
        fn from(value: EventConnLost) -> Self {
            Self::Disconnected
        }
    }

    impl From<EventRuntimeError> for TubeError {
        fn from(value: EventRuntimeError) -> Self {
            Self::ExecFailed
        }
    }

    impl From<EventTubeErr> for TubeError {
        fn from(value: EventTubeErr) -> Self {
            Self::OtherError(value.err_code)
        }
    }
}

pub mod detector {
    use crate::hw_comm::bmd_frames::{HwResp, ReqCmd, RpConnError};
    use crate::hw_comm::{
        DTR_BIN_ENABLE, DTR_BIN_VALUE, DTR_DEAD_TIME, DTR_ERR_CONN_LOST, DTR_ERR_LVDS,
        DTR_ERR_UNABLE_CONNECT, DTR_EVENT_CONNECTED, DTR_EVENT_SCAN_ABORTED, DTR_EVENT_SCAN_DONE,
        DTR_HIGH_VOL, DTR_PARAM, DTR_PING, DTR_RESET, DTR_START, DTR_STATE, DTR_STOP, DTR_SUM_TIME,
    };
    use byteorder::{ByteOrder, LittleEndian};
    use bytes::BytesMut;
    use nix::libc::link;

    pub struct Ping;

    impl From<Ping> for ReqCmd {
        fn from(value: Ping) -> Self {
            Self {
                id: DTR_PING,
                payload: None,
            }
        }
    }

    pub struct Pong;

    impl TryFrom<HwResp> for Pong {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("detector: ping failed")?;
            Ok(Self)
        }
    }

    pub struct GetState;

    impl From<GetState> for ReqCmd {
        fn from(value: GetState) -> Self {
            Self {
                id: DTR_STATE,
                payload: None,
            }
        }
    }

    #[derive(Copy, Clone)]
    pub enum DetectorConnState {
        Disconnected,
        HangUp,
        Idle,
        Busy,
    }

    impl ToString for DetectorConnState {
        fn to_string(&self) -> String {
            match self {
                DetectorConnState::Disconnected => "disconnected".to_string(),
                DetectorConnState::HangUp => "hang_up".to_string(),
                DetectorConnState::Idle => "idle".to_string(),
                DetectorConnState::Busy => "busy".to_string(),
            }
        }
    }

    impl From<u32> for DetectorConnState {
        fn from(value: u32) -> Self {
            match value {
                0 => DetectorConnState::Disconnected,
                1 => DetectorConnState::HangUp,
                2 => DetectorConnState::Idle,
                3 => DetectorConnState::Busy,
                _ => DetectorConnState::HangUp,
            }
        }
    }

    pub struct DetectorState {
        pub state: DetectorConnState,
        pub pfb_temp: f64,
        pub pcm0_temp: f64,
        pub pcm1_temp: f64,
        pub high_vol: f64,
    }

    impl TryFrom<HwResp> for DetectorState {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("detector: get state failed")?;
            value.validate_payload_len(value.len)?;

            Ok(Self {
                state: LittleEndian::read_u32(value.data[..4].as_ref()).into(),
                pfb_temp: LittleEndian::read_u32(value.data[4..8].as_ref()) as f64 / 100.0,
                pcm0_temp: LittleEndian::read_u32(value.data[8..12].as_ref()) as f64 / 100.0,
                pcm1_temp: LittleEndian::read_u32(value.data[12..16].as_ref()) as f64 / 100.0,
                high_vol: LittleEndian::read_u32(value.data[16..20].as_ref()) as f64 / 10.0,
            })
        }
    }

    pub struct GetParam;

    impl From<GetParam> for ReqCmd {
        fn from(value: GetParam) -> Self {
            Self {
                id: DTR_PARAM,
                payload: None,
            }
        }
    }

    pub struct DetectorParam {
        pub sum_time_us: f64,
        pub dead_time_us: f64,
    }

    impl TryFrom<HwResp> for DetectorParam {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("detector: get param failed")?;

            Ok(Self {
                sum_time_us: LittleEndian::read_u32(value.data[..4].as_ref()) as f64 / 10.0,
                dead_time_us: LittleEndian::read_u32(value.data[4..8].as_ref()) as f64 / 10.0,
            })
        }
    }

    pub struct SetSumTime {
        pub sum_time_us: f64,
    }

    impl From<SetSumTime> for ReqCmd {
        fn from(value: SetSumTime) -> Self {
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_u32(buf.as_mut(), (value.sum_time_us * 10.0) as u32);
            Self {
                id: DTR_SUM_TIME,
                payload: Some(buf.freeze()),
            }
        }
    }

    pub struct SetStart {
        pub count: u32,
    }

    impl From<SetStart> for ReqCmd {
        fn from(value: SetStart) -> Self {
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_u32(buf.as_mut(), value.count);
            Self {
                id: DTR_START,
                payload: Some(buf.freeze()),
            }
        }
    }

    pub struct SetDeadTime {
        pub dead_time_us: f64,
    }

    impl From<SetDeadTime> for ReqCmd {
        fn from(value: SetDeadTime) -> Self {
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_u32(buf.as_mut(), (value.dead_time_us * 10.0) as u32);
            Self {
                id: DTR_DEAD_TIME,
                payload: Some(buf.freeze()),
            }
        }
    }

    pub struct SetHighVol {
        pub voltage: f64,
    }

    impl From<SetHighVol> for ReqCmd {
        fn from(value: SetHighVol) -> Self {
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_u32(buf.as_mut(), (value.voltage * 10.0) as u32);

            Self {
                id: DTR_HIGH_VOL,
                payload: Some(buf.freeze()),
            }
        }
    }

    pub struct SetEnabledBins {
        pub bin0: bool,
        pub bin1: bool,
        pub bin2: bool,
        pub bin3: bool,
        pub bin4: bool,
    }

    impl From<SetEnabledBins> for ReqCmd {
        fn from(value: SetEnabledBins) -> Self {
            let bin0 = match value.bin0 {
                true => 0x01u32,
                false => 0x00u32,
            };
            let bin1 = match value.bin1 {
                true => 0x02u32,
                false => 0x00u32,
            };
            let bin2 = match value.bin2 {
                true => 0x04u32,
                false => 0x00u32,
            };
            let bin3 = match value.bin3 {
                true => 0x08u32,
                false => 0x00u32,
            };
            let bin4 = match value.bin4 {
                true => 0x10u32,
                false => 0x00u32,
            };
            let r = bin0 | bin1 | bin2 | bin3 | bin4;
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_u32(buf.as_mut(), r);
            Self {
                id: DTR_BIN_ENABLE,
                payload: Some(buf.freeze()),
            }
        }
    }

    pub struct AbortScan;

    impl From<AbortScan> for ReqCmd {
        fn from(value: AbortScan) -> Self {
            Self {
                id: DTR_STOP,
                payload: None,
            }
        }
    }

    pub struct SetBinValue {
        pub value: u32,
        pub id: u32,
    }

    impl From<SetBinValue> for ReqCmd {
        fn from(value: SetBinValue) -> Self {
            let mut buf = BytesMut::zeroed(8);
            LittleEndian::write_u32(buf.as_mut(), value.value);
            LittleEndian::write_u32(buf[4..8].as_mut(), value.id);
            Self {
                id: DTR_BIN_VALUE,
                payload: Some(buf.freeze()),
            }
        }
    }

    pub struct Reset;

    impl From<Reset> for ReqCmd {
        fn from(value: Reset) -> Self {
            Self {
                id: DTR_RESET,
                payload: None,
            }
        }
    }

    #[derive(Debug)]
    pub struct EventConnected;

    impl TryFrom<HwResp> for EventConnected {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == DTR_EVENT_CONNECTED {
                true => Ok(EventConnected),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a detector connected event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventScanDone;

    impl TryFrom<HwResp> for EventScanDone {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == DTR_EVENT_SCAN_DONE {
                true => Ok(EventScanDone),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a detector scan done event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventScanAborted;

    impl TryFrom<HwResp> for EventScanAborted {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == DTR_EVENT_SCAN_ABORTED {
                true => Ok(EventScanAborted),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a detector scan aborted event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct ErrUnableConnect;

    impl TryFrom<HwResp> for ErrUnableConnect {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == DTR_ERR_UNABLE_CONNECT {
                true => Ok(ErrUnableConnect),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a detector unable connect event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct ErrConnLost;

    impl TryFrom<HwResp> for ErrConnLost {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == DTR_ERR_CONN_LOST {
                true => Ok(ErrConnLost),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a detector conn lost event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct ErrLVDS;

    impl TryFrom<HwResp> for ErrLVDS {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == DTR_ERR_LVDS {
                true => Ok(ErrLVDS),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a detector lvds error event".to_string(),
                }),
            }
        }
    }

    pub enum DetectorError {
        HangUp,
        Disconnected,
    }

    impl From<ErrConnLost> for DetectorError {
        fn from(value: ErrConnLost) -> Self {
            Self::Disconnected
        }
    }

    impl From<ErrUnableConnect> for DetectorError {
        fn from(value: ErrUnableConnect) -> Self {
            Self::HangUp
        }
    }
}

pub mod motor {
    use crate::hw_comm::bmd_frames::{HwResp, ReqCmd, RpConnError};
    use crate::hw_comm::{
        MOTOR_AUTO_RESET, MOTOR_EVENT_CONNECTED, MOTOR_EVENT_DISCONNECTED, MOTOR_EVENT_FAULT,
        MOTOR_EVENT_RESET_DONE, MOTOR_EVENT_STABLE_MOVE_DONE, MOTOR_EVENT_TARGET_REACHED,
        MOTOR_EVENT_TORQUE_TOO_HIGH, MOTOR_EVENT_UNREACHABLE, MOTOR_PING, MOTOR_RELEASE,
        MOTOR_SET_POS_SPEED, MOTOR_STATE, MOTOR_XY_GAP,
    };
    use byteorder::{ByteOrder, LittleEndian};
    use bytes::BytesMut;
    use std::fmt::Display;

    #[derive(Clone, Copy)]
    pub enum Direction {
        X,
        Y,
    }

    impl Display for Direction {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            let str = match self {
                Direction::X => "X".to_string(),
                Direction::Y => "Y".to_string(),
            };
            write!(f, "{}", str)
        }
    }

    pub struct Ping {
        pub direction: Direction,
    }

    impl From<Ping> for ReqCmd {
        fn from(value: Ping) -> Self {
            match value.direction {
                Direction::X => Self {
                    id: MOTOR_PING,
                    payload: None,
                },
                Direction::Y => Self {
                    id: MOTOR_PING + MOTOR_XY_GAP,
                    payload: None,
                },
            }
        }
    }

    pub struct Pong;

    impl TryFrom<HwResp> for Pong {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("detector: ping failed")?;
            Ok(Self)
        }
    }

    pub struct GetState {
        pub direction: Direction,
    }

    impl From<GetState> for ReqCmd {
        fn from(value: GetState) -> Self {
            match value.direction {
                Direction::X => Self {
                    id: MOTOR_STATE,
                    payload: None,
                },
                Direction::Y => Self {
                    id: MOTOR_STATE + MOTOR_XY_GAP,
                    payload: None,
                },
            }
        }
    }

    #[derive(Debug)]
    pub enum ConnectionState {
        Disconnected,
        Released,
        Fault,
        Moving,
        SpeedMoving,
        Resetting,
        SpeedSteady,
        Anchored,
        SpeedDecreasing,
    }

    impl ConnectionState {
        pub fn is_ok(&self) -> bool {
            !matches!(self, ConnectionState::Disconnected | ConnectionState::Fault)
        }
    }

    impl From<u32> for ConnectionState {
        fn from(value: u32) -> Self {
            match value {
                0 => ConnectionState::Disconnected,
                1 => ConnectionState::Released,
                2 => ConnectionState::Fault,
                3 => ConnectionState::Moving,
                4 => ConnectionState::SpeedMoving,
                5 => ConnectionState::Resetting,
                6 => ConnectionState::SpeedSteady,
                7 => ConnectionState::Anchored,
                8 => ConnectionState::SpeedDecreasing,
                _ => ConnectionState::Fault,
            }
        }
    }

    impl Display for ConnectionState {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            let str = match self {
                ConnectionState::Disconnected => "disconnected".to_string(),
                ConnectionState::Released => "released".to_string(),
                ConnectionState::Fault => "fault".to_string(),
                ConnectionState::Moving => "moving".to_string(),
                ConnectionState::SpeedMoving => "speed_moving".to_string(),
                ConnectionState::Resetting => "resetting".to_string(),
                ConnectionState::SpeedSteady => "speed_steady".to_string(),
                ConnectionState::Anchored => "anchored".to_string(),
                ConnectionState::SpeedDecreasing => "speed_decreasing".to_string(),
            };
            write!(f, "{}", str)
        }
    }

    #[derive(Debug)]
    pub struct MotorState {
        pub state: ConnectionState,
        pub current_pos: f64,
        pub current_speed: f64,
        pub update_time: u64,
        pub err_code: u32,
    }

    impl TryFrom<HwResp> for MotorState {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("motor: get motor state failed")?;
            Ok(Self {
                state: LittleEndian::read_u32(value.data[..4].as_ref()).into(),
                current_pos: LittleEndian::read_i32(value.data[4..8].as_ref()) as f64 * 0.01,
                current_speed: LittleEndian::read_i32(value.data[8..12].as_ref()) as f64 * 0.01,
                update_time: LittleEndian::read_u64(value.data[12..20].as_ref()),
                err_code: LittleEndian::read_u32(value.data[20..].as_ref()),
            })
        }
    }

    pub struct SetPosition {
        pub direction: Direction,
        pub position: f64, // unit is mm
    }

    impl From<SetPosition> for ReqCmd {
        fn from(value: SetPosition) -> Self {
            let mut buf = BytesMut::zeroed(8);
            LittleEndian::write_u32(buf[..4].as_mut(), 2);
            LittleEndian::write_u32(buf[4..8].as_mut(), (value.position * 100.0) as u32);
            match value.direction {
                Direction::X => Self {
                    id: MOTOR_SET_POS_SPEED,
                    payload: Some(buf.freeze()),
                },
                Direction::Y => Self {
                    id: MOTOR_SET_POS_SPEED + MOTOR_XY_GAP,
                    payload: Some(buf.freeze()),
                },
            }
        }
    }

    #[derive(Clone, Copy, Debug)]
    pub enum StableSpeedLimitType {
        Smallest,
        Largest,
    }

    #[derive(Copy, Clone)]
    pub struct StableSpeedParam {
        pub limit_type: StableSpeedLimitType,
        pub limit_value: f64,
    }
    pub struct SetSpeed {
        pub direction: Direction,
        pub speed: f64,
        pub stable_speed_param: Option<StableSpeedParam>,
    }

    impl From<SetSpeed> for ReqCmd {
        fn from(value: SetSpeed) -> Self {
            let mut buf = BytesMut::zeroed(match value.stable_speed_param {
                None => 8,
                Some(_) => 16,
            });
            LittleEndian::write_u32(buf[..4].as_mut(), 1);
            LittleEndian::write_i32(buf[4..8].as_mut(), (value.speed * 100.0) as i32);
            if let Some(stable_param) = value.stable_speed_param {
                let limit_type = match stable_param.limit_type {
                    StableSpeedLimitType::Smallest => 1_u32,
                    StableSpeedLimitType::Largest => 2,
                };
                LittleEndian::write_u32(buf[8..12].as_mut(), limit_type);
                LittleEndian::write_i32(
                    buf[12..16].as_mut(),
                    (stable_param.limit_value * 100.0) as i32,
                );
            }
            match value.direction {
                Direction::X => Self {
                    id: MOTOR_SET_POS_SPEED,
                    payload: Some(buf.freeze()),
                },
                Direction::Y => Self {
                    id: MOTOR_SET_POS_SPEED + MOTOR_XY_GAP,
                    payload: Some(buf.freeze()),
                },
            }
        }
    }

    /// 电机自动归零
    pub struct AutoReset {
        pub direction: Direction,
    }

    impl From<AutoReset> for ReqCmd {
        fn from(value: AutoReset) -> Self {
            match value.direction {
                Direction::X => Self {
                    id: MOTOR_AUTO_RESET,
                    payload: None,
                },
                Direction::Y => Self {
                    id: MOTOR_AUTO_RESET + MOTOR_XY_GAP,
                    payload: None,
                },
            }
        }
    }

    /// 关闭驱动并释放电机
    pub struct Release {
        pub direction: Direction,
    }

    impl From<Release> for ReqCmd {
        fn from(value: Release) -> Self {
            match value.direction {
                Direction::X => Self {
                    id: MOTOR_RELEASE,
                    payload: None,
                },
                Direction::Y => Self {
                    id: MOTOR_RELEASE + MOTOR_XY_GAP,
                    payload: None,
                },
            }
        }
    }

    #[derive(Debug)]
    pub struct EventXPositionReached;

    impl TryFrom<HwResp> for EventXPositionReached {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == MOTOR_EVENT_TARGET_REACHED {
                true => Ok(EventXPositionReached),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a x position reached event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventYPositionReached;
    impl TryFrom<HwResp> for EventYPositionReached {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_TARGET_REACHED + MOTOR_XY_GAP;
            match value.id == code {
                true => Ok(EventYPositionReached),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a y position reached event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventXStableSpeedMoveDone;
    impl TryFrom<HwResp> for EventXStableSpeedMoveDone {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == MOTOR_EVENT_STABLE_MOVE_DONE {
                true => Ok(EventXStableSpeedMoveDone),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a x-axial stable speed move done event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventYStableSpeedMoveDone;
    impl TryFrom<HwResp> for EventYStableSpeedMoveDone {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == MOTOR_EVENT_STABLE_MOVE_DONE + MOTOR_XY_GAP {
                true => Ok(EventYStableSpeedMoveDone),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a y-axial stable speed move done event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventXPositionUnreachable;
    impl TryFrom<HwResp> for EventXPositionUnreachable {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_UNREACHABLE;
            match value.id == code {
                true => Ok(EventXPositionUnreachable),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a x position unreachable event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventYPositionUnreachable;
    impl TryFrom<HwResp> for EventYPositionUnreachable {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_UNREACHABLE + MOTOR_XY_GAP;
            match value.id == code {
                true => Ok(EventYPositionUnreachable),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a y position unreachable event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventXTorqueTooHigh;
    impl TryFrom<HwResp> for EventXTorqueTooHigh {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_TORQUE_TOO_HIGH;
            match value.id == code {
                true => Ok(EventXTorqueTooHigh),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a x torque too high event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventYTorqueTooHigh;
    impl TryFrom<HwResp> for EventYTorqueTooHigh {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_TORQUE_TOO_HIGH + MOTOR_XY_GAP;
            match value.id == code {
                true => Ok(EventYTorqueTooHigh),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a y torque too high event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventXResetDone;
    impl TryFrom<HwResp> for EventXResetDone {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_RESET_DONE;
            match value.id == code {
                true => Ok(EventXResetDone),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a x reset done event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventYResetDone;
    impl TryFrom<HwResp> for EventYResetDone {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_RESET_DONE + MOTOR_XY_GAP;
            match value.id == code {
                true => Ok(EventYResetDone),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a y reset done event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventXConnected;
    impl TryFrom<HwResp> for EventXConnected {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_CONNECTED;
            match value.id == code {
                true => Ok(EventXConnected),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a x connected event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventYConnected;
    impl TryFrom<HwResp> for EventYConnected {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_CONNECTED + MOTOR_XY_GAP;
            match value.id == code {
                true => Ok(EventYConnected),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a y connected event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventXDisconnect;
    impl TryFrom<HwResp> for EventXDisconnect {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_DISCONNECTED;
            match value.id == code {
                true => Ok(EventXDisconnect),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a x disconnected event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventYDisconnect;
    impl TryFrom<HwResp> for EventYDisconnect {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_DISCONNECTED + MOTOR_XY_GAP;
            match value.id == code {
                true => Ok(EventYDisconnect),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a y disconnected event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventXFault {
        pub err_code: u32,
    }
    impl TryFrom<HwResp> for EventXFault {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_FAULT;
            match value.id == code {
                true => Ok(EventXFault {
                    err_code: LittleEndian::read_u32(value.data.as_ref()),
                }),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a x fault event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventYFault {
        pub err_code: u32,
    }
    impl TryFrom<HwResp> for EventYFault {
        type Error = RpConnError;
        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            let code = MOTOR_EVENT_FAULT + MOTOR_XY_GAP;
            match value.id == code {
                true => Ok(EventYFault {
                    err_code: LittleEndian::read_u32(value.data.as_ref()),
                }),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a y fault event".to_string(),
                }),
            }
        }
    }

    pub enum MotorError {}
}

pub mod power {
    use crate::hw_comm::bmd_frames::{HwResp, ReqCmd, RpConnError};
    use crate::hw_comm::{
        POWER_EVENT_EMERGENCY_STOP, POWER_EVENT_EMERGENCY_STOP_CANCEL, POWER_EVENT_LASER_STATE,
        POWER_LASER, POWER_MOTOR, POWER_PING, POWER_STATE, POWER_TUBE,
    };
    use byteorder::{ByteOrder, LittleEndian};
    use bytes::{Bytes, BytesMut};

    pub struct Ping;

    impl From<Ping> for ReqCmd {
        fn from(value: Ping) -> Self {
            Self {
                id: POWER_PING,
                payload: None,
            }
        }
    }

    pub struct Pong;

    impl TryFrom<HwResp> for Pong {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("power: ping failed")?;

            Ok(Self)
        }
    }

    pub struct GetState;

    impl From<GetState> for ReqCmd {
        fn from(value: GetState) -> Self {
            Self {
                id: POWER_STATE,
                payload: None,
            }
        }
    }

    #[derive(Debug)]
    pub struct PowerState {
        pub x_motor_on: bool,
        pub y_motor_on: bool,
        pub tube_on: bool,
        pub laser_on: bool,
    }

    impl TryFrom<HwResp> for PowerState {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("power: get state failed")?;
            value.validate_payload_len(4)?;

            let code = LittleEndian::read_u32(value.data[..4].as_ref());
            Ok(Self {
                x_motor_on: code & 0x01 > 0,
                y_motor_on: code & 0x02 > 0,
                tube_on: code & 0x04 > 0,
                laser_on: code & 0x10 > 0,
            })
        }
    }

    pub struct SetTubePower {
        pub is_on: bool,
    }

    impl From<SetTubePower> for ReqCmd {
        fn from(value: SetTubePower) -> Self {
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_u32(
                buf.as_mut(),
                match value.is_on {
                    true => 1,
                    false => 0,
                },
            );
            Self {
                id: POWER_TUBE,
                payload: Some(buf.freeze()),
            }
        }
    }

    pub struct SetLaserPower {
        pub is_on: bool,
    }

    impl From<SetLaserPower> for ReqCmd {
        fn from(value: SetLaserPower) -> Self {
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_u32(
                buf.as_mut(),
                match value.is_on {
                    true => 1,
                    false => 0,
                },
            );
            Self {
                id: POWER_LASER,
                payload: Some(buf.freeze()),
            }
        }
    }

    pub struct SetMotorPower {
        pub is_on: bool,
    }

    impl From<SetMotorPower> for ReqCmd {
        fn from(value: SetMotorPower) -> Self {
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_u32(
                buf.as_mut(),
                match value.is_on {
                    true => 1,
                    false => 0,
                },
            );
            Self {
                id: POWER_MOTOR,
                payload: Some(buf.freeze()),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventEmergencyStop;

    impl TryFrom<HwResp> for EventEmergencyStop {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == POWER_EVENT_EMERGENCY_STOP {
                true => Ok(EventEmergencyStop),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a emergency stop event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventEmergencyStopCancel;

    impl TryFrom<HwResp> for EventEmergencyStopCancel {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == POWER_EVENT_EMERGENCY_STOP_CANCEL {
                true => Ok(EventEmergencyStopCancel),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a emergency stop removed event".to_string(),
                }),
            }
        }
    }

    #[derive(Debug)]
    pub struct EventLaserState {
        pub is_on: bool,
    }

    impl TryFrom<HwResp> for EventLaserState {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == POWER_EVENT_LASER_STATE {
                true => Ok(EventLaserState {
                    is_on: LittleEndian::read_u32(value.data[..4].as_ref()) > 0,
                }),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a laser state event".to_string(),
                }),
            }
        }
    }
}

pub mod keypad {
    use crate::hw_comm::bmd_frames::ReqCmd;
    use crate::hw_comm::KEY_LOCK_UNLOCK;
    use byteorder::{ByteOrder, LittleEndian};
    use bytes::BytesMut;

    pub struct SetKeyLock {
        pub is_lock: bool,
    }

    impl From<SetKeyLock> for ReqCmd {
        fn from(value: SetKeyLock) -> Self {
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_u32(
                buf.as_mut(),
                match value.is_lock {
                    true => 1,
                    false => 0,
                },
            );
            Self {
                id: KEY_LOCK_UNLOCK,
                payload: Some(buf.freeze()),
            }
        }
    }
}

pub mod log_guard {
    use crate::hw_comm::bmd_frames::ReqCmd;
    use crate::hw_comm::{LOG_GET_VERSION, LOG_SET_LEVEL};
    use byteorder::{ByteOrder, LittleEndian};
    use bytes::BytesMut;

    pub struct GetVersion;

    impl From<GetVersion> for ReqCmd {
        fn from(_: GetVersion) -> Self {
            Self {
                id: LOG_GET_VERSION,
                payload: None,
            }
        }
    }

    pub struct SetLevel {
        pub level: i32,
    }

    impl From<SetLevel> for ReqCmd {
        fn from(value: SetLevel) -> Self {
            let mut buf = BytesMut::zeroed(4);
            LittleEndian::write_i32(buf.as_mut(), value.level);
            Self {
                id: LOG_SET_LEVEL,
                payload: Some(buf.freeze()),
            }
        }
    }
}

pub mod pc {
    use crate::hw_comm::bmd_frames::{HwResp, RpConnError};
    use crate::hw_comm::PC_CONN_LOST;

    #[derive(Debug)]
    pub struct PcConnLostEvent;

    impl TryFrom<HwResp> for PcConnLostEvent {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            match value.id == PC_CONN_LOST {
                true => Ok(PcConnLostEvent),
                _ => Err(RpConnError {
                    code: -109,
                    msg: "not a pc conn lost event".to_string(),
                }),
            }
        }
    }
}
