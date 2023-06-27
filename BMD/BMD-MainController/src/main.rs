mod controller;
mod hw_comm;
mod device;

use log::{info, LevelFilter};

use std::fs::File;
use std::io::Write;
use env_logger::{Builder, Target};
use crate::controller::serve;

#[macro_use]
extern crate log;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    Builder::from_default_env().filter_level(LevelFilter::Info).init();
    let addr = "[::1]:9900".parse()?;
    serve(addr, true).await?;
    Ok(())
}
