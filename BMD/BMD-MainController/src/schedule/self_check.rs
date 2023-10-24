enum MachineState {
    SelfChecking,
    Fatal(String),
    Normal,
    EmergencyStop,
}

pub struct SelfCheck {}
