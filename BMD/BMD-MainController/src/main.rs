mod controller;
mod hw_comm;
mod device;

use std::fs::File;
use std::io::Write;
use crate::controller::serve;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let addr = "[::1]:9900".parse()?;
    serve(addr, true).await?;
    Ok(())
}
