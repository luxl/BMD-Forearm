use crate::device::{GrpcRequest, HwIdType};
use crate::hw_comm::bmd_frames::RpConnError;
use bytes::{Bytes, BytesMut};
use i2cdev::core::I2CDevice;
use i2cdev::linux::{LinuxI2CDevice, LinuxI2CError};
use memmap::{Mmap, MmapOptions};
use std::fs::File;
use tokio::sync::mpsc;

pub struct HwIdQuery {
    i2c_dev: String,
    grpc_rx: mpsc::Receiver<GrpcRequest>,
}

impl HwIdQuery {
    pub fn new(grpc_rx: mpsc::Receiver<GrpcRequest>, dev: String) -> Self {
        Self {
            grpc_rx,
            i2c_dev: dev,
        }
    }

    pub async fn serve(&mut self) -> anyhow::Result<()> {
        while let Some(req) = self.grpc_rx.recv().await {
            match req {
                GrpcRequest::HwId { id_type, resp_tx } => match id_type {
                    HwIdType::Fpga => {
                        log::info!("get query fpga id req");
                        let id = self.get_fpga_id().map_err(|e| RpConnError {
                            code: -455,
                            msg: e.to_string(),
                        });
                        let _ = resp_tx.send(id);
                    }
                    HwIdType::Linux => {
                        log::info!("get query linux id req");
                        let id = self.get_linux_id().map_err(|e| RpConnError {
                            code: -456,
                            msg: e.to_string(),
                        });
                        let _ = resp_tx.send(id);
                    }
                },
                _ => {
                    log::warn!("only support get id request");
                }
            }
        }
        Ok(())
    }

    fn get_linux_id(&self) -> Result<Bytes, LinuxI2CError> {
        let mut dev = LinuxI2CDevice::new(self.i2c_dev.as_str(), 0x51)?;
        let mut buf = BytesMut::zeroed(6);
        for i in 0..6u8 {
            buf[i as usize] = dev.smbus_read_byte_data(0xFA + i)?;
        }

        Ok(buf.freeze())
    }

    fn get_fpga_id(&self) -> anyhow::Result<Bytes> {
        let file = File::open("/dev/mem")?;
        let mmap = unsafe { MmapOptions::new().offset(0x43C00120).len(8).map(&file)? };
        let mut x = BytesMut::from(&mmap[..]);
        x.reverse();
        Ok(x.freeze())
    }
}
