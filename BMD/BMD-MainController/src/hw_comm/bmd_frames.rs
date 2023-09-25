use crate::hw_comm::bmd_frames::RespFlag::Ack;
use byteorder::{ByteOrder, LittleEndian};
use bytes::{Bytes, BytesMut};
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

pub struct ReqCmd {
    pub id: u32,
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

pub struct HwResp {
    pub id: u32,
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
        if let RespFlag::Err = self.flag.into() {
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

pub enum RespFlag {
    Ack,
    Err,
    StreamEnd,
    Stream,
    Unknown(u16),
}

impl From<u16> for RespFlag {
    fn from(value: u16) -> Self {
        match value {
            0x01 => Ack,
            0x03 => RespFlag::Err,
            0x04 => RespFlag::StreamEnd,
            0x08 => RespFlag::Stream,
            _ => RespFlag::Unknown(value),
        }
    }
}

pub struct RpCodec;

impl Decoder for RpCodec {
    type Item = HwResp;
    type Error = std::io::Error;

    fn decode(&mut self, src: &mut BytesMut) -> Result<Option<Self::Item>, Self::Error> {
        if src.len() < 8 {
            src.reserve(8);
            return Ok(None);
        }

        let len = LittleEndian::read_u16(src[6..8].as_ref());
        if src.len() < (8 + len) as usize {
            src.reserve((8 + len) as usize);
            return Ok(None);
        }
        // let data = match len == 0 {
        //     true => Bytes::new(),
        //     false => Bytes::from(src[8..].to_vec()),
        // };

        Ok(Some(HwResp {
            id: LittleEndian::read_u32(src.split_to(4).as_ref()),
            flag: LittleEndian::read_u16(src.split_to(2).as_ref()),
            len: LittleEndian::read_u16(src.split_to(2).as_ref()),
            data: src.split_to(len as usize).freeze(),
        }))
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
    use crate::hw_comm::bmd_frames::{HwResp, ReqCmd, RespFlag, RpConnError};
    use byteorder::{ByteOrder, LittleEndian};
    use bytes::{Bytes, BytesMut};

    pub const TUBE_PING: u32 = 0x0200;
    pub const TUBE_STATE: u32 = 0x0201;
    pub const TUBE_PARAM: u32 = 0x0202;
    pub const TUBE_VOL_CURRENT: u32 = 0x0203;
    pub const TUBE_ON_OFF: u32 = 0x0204;
    pub const TUBE_LAST_ERROR: u32 = 0x0205;
    pub const TUBE_EVENT_CONNECTED: u32 = 0x0210;
    pub const TUBE_EVENT_UNABLE_CONNECT: u32 = 0x0220;
    pub const TUBE_EVENT_LOST_CONNECT: u32 = 0x0221;
    pub const TUBE_EVENT_SET_ERROR: u32 = 0x0222;
    pub const TUBE_EVENT_ERROR: u32 = 0x0223;
    pub struct Ping {}

    impl From<Ping> for ReqCmd {
        fn from(value: Ping) -> Self {
            Self {
                id: TUBE_PING,
                payload: None,
            }
        }
    }
    pub struct Pong {}

    impl From<HwResp> for Pong {
        fn from(value: HwResp) -> Self {
            Self {}
        }
    }

    pub struct GetState {}

    impl From<GetState> for ReqCmd {
        fn from(value: GetState) -> Self {
            Self {
                id: TUBE_STATE,
                payload: None,
            }
        }
    }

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

    pub enum XRayState {
        ON,
        OFF,
        Unknown(u32),
    }

    impl From<u32> for XRayState {
        fn from(value: u32) -> Self {
            match value {
                0 => XRayState::ON,
                1 => XRayState::OFF,
                _ => XRayState::Unknown(value),
            }
        }
    }

    pub struct TubeState {
        pub conn_state: TubeConnectionState,
        pub voltage: f32,
        pub current: f32,
        pub oil_temp: f32,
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
                voltage: LittleEndian::read_u32(value.data[4..8].as_ref()) as f32 / 100.0,
                current: LittleEndian::read_u32(value.data[8..12].as_ref()) as f32 / 100.0,
                oil_temp: LittleEndian::read_u32(value.data[12..16].as_ref()) as f32 / 100.0,
                filament_current: LittleEndian::read_u32(value.data[16..20].as_ref()),
                xray_state: LittleEndian::read_u32(value.data[16..20].as_ref()).into(),
            })
        }
    }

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
        pub max_voltage: f32, // kV
        pub max_current: f32, // mA
    }

    impl TryFrom<HwResp> for TubeParam {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("tube: get param failed")?;
            value.validate_payload_len(4 * 2)?;

            Ok(Self {
                max_voltage: (LittleEndian::read_u32(value.data[0..4].as_ref()) as f32 / 100.0),
                max_current: (LittleEndian::read_u32(value.data[4..8].as_ref()) as f32 / 1000.0),
            })
        }
    }

    pub struct SetVoltageCurrent {
        pub voltage: f32, // kV
        pub current: f32, // mA
    }

    impl From<SetVoltageCurrent> for ReqCmd {
        fn from(value: SetVoltageCurrent) -> Self {
            let mut body = BytesMut::with_capacity(4 * 2);
            LittleEndian::write_u32(body[0..4].as_mut(), (value.voltage * 100.0) as u32);
            LittleEndian::write_u32(body[4..8].as_mut(), (value.voltage * 100.0) as u32);

            Self {
                id: TUBE_VOL_CURRENT,
                payload: Some(body.freeze()),
            }
        }
    }

    pub enum VoltageCurrentSetResp {
        Executed,
        Failed,
        OutOfRange,
        Unknown,
    }

    impl TryFrom<HwResp> for VoltageCurrentSetResp {
        type Error = RpConnError;

        fn try_from(value: HwResp) -> Result<Self, Self::Error> {
            value.validate_flag("tube: set voltage and current failed")?;
            value.validate_payload_len(4)?;

            let r = match LittleEndian::read_u32(value.data[..4].as_ref()) {
                _ => VoltageCurrentSetResp::Unknown,
            };

            todo!()
        }
    }
}
