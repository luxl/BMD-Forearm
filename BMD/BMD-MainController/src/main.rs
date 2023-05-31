mod controller;
mod rtos_comm;

use crate::controller::serve;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let addr = "[::1]:9900".parse()?;
    serve(addr).await?;
    Ok(())
}
