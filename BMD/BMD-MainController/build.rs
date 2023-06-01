fn main() -> Result<(), Box<dyn std::error::Error>> {
    tonic_build::compile_protos("src/proto/bmd_control.proto")?;
    Ok(())
}