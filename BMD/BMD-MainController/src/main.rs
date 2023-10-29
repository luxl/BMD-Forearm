mod controller;
mod device;
mod hw_comm;
mod schedule;

use log::{info, LevelFilter};

use crate::controller::serve;
use env_logger::{Builder, Target};
use std::fs::File;
use std::io::Write;

#[macro_use]
extern crate log;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    Builder::from_default_env()
        .filter_level(LevelFilter::Info)
        .init();
    let addr = "0.0.0.0:9900".parse()?;
    serve(addr, false).await?;
    Ok(())
}
