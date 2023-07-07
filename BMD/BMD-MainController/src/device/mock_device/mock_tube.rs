type MsgResp = tokio::sync::oneshot::Sender<i32>;

pub enum TubeMsg{
    Start{voltage: f32, current: f32, resp_tx: MsgResp},
    Stop{resp_tx: MsgResp},
}

pub struct MockTube {
    voltage: f32,
    current: f32,
    is_exposure: bool
}

impl MockTube {
    pub fn new() -> Self{
        Self{
            voltage: 0.0,
            current: 0.0,
            is_exposure: false
        }
    }

    pub async fn is_exp(&self) -> bool {
        self.is_exposure
    }

    pub async fn voltage_and_current(&self) -> (f32, f32){
        (self.voltage, self.current)
    }

    pub fn start_exp(&mut self, voltage: f32, current: f32) -> i32 {
        self.voltage = voltage;
        self.current = current;
        self.is_exposure = true;
        0
    }
    
    pub fn stop_exp(&mut self) -> i32 {
        self.is_exposure = false;
        0
    }
}