pub struct MockBeam{
    is_open: bool
}

impl MockBeam {
    pub fn new() -> Self {
        Self{
            is_open: false
        }
    }

    pub async fn is_open(&self) -> bool {
        self.is_open
    }

    pub async fn open_beam(&mut self) -> i32 {
        self.is_open = true;
        0
    }

    pub async fn close_beam(&mut self) -> i32 {
        self.is_open = false;
        0
    }
}