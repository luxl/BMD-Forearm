pub struct MockDevice {
    table_position: f32,
    table_speed: f32,
    arm_position: f32,
    is_tube_exp: bool,
    detector_bin_threshold: [u16; 5],
    detector_bin_enable: [bool; 5],
}

