use crate::device::bmd_device::UpperCmdMsg;
use crate::hw_comm::bmd_frames::detector::DetectorConnState;
use crate::hw_comm::bmd_frames::motor::Direction;
use crate::hw_comm::bmd_frames::power::PowerState;
use crate::hw_comm::bmd_frames::{motor, power, tube, HwResp, RpConnError};
use crate::hw_comm::{
    DetectorRawInstructions, MotorEvents, MotorRawInstructions, PowerEvents, PowerRawInstructions,
    TubeRawInstructions,
};
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::{broadcast, Mutex};
use tokio::sync::{mpsc, MutexGuard};
use tokio::time;
use tokio_stream::StreamExt;

#[derive(Clone, Debug)]
pub enum MachineState {
    UnInit,
    SelfChecking,
    Fatal(String),
    Normal,
    EmergencyStop,
}

impl ToString for MachineState {
    fn to_string(&self) -> String {
        match self {
            MachineState::UnInit => "not_init".to_string(),
            MachineState::SelfChecking => "self_checking".to_string(),
            MachineState::Fatal(e) => format!("fatal: {}", e).to_string(),
            MachineState::Normal => "normal".to_string(),
            MachineState::EmergencyStop => "emergency_stop".to_string(),
        }
    }
}

pub struct SelfCheck {
    upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
    event_tx: broadcast::Sender<HwResp>,
    check_state_tx: broadcast::Sender<MachineState>,
    check_state_rx: broadcast::Receiver<MachineState>,
    do_check_tx: mpsc::Sender<()>,
    do_check_rx: mpsc::Receiver<()>,
    state: Arc<Mutex<MachineState>>,
}

impl SelfCheck {
    pub fn new(
        upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
        event_tx: broadcast::Sender<HwResp>,
    ) -> Self {
        let (check_state_tx, check_state_rx) = broadcast::channel(2);
        let (do_check_tx, do_check_rx) = mpsc::channel(2);
        Self {
            upper_cmd_tx,
            event_tx,
            check_state_rx,
            check_state_tx,
            do_check_tx,
            do_check_rx,
            state: Arc::new(Mutex::new(MachineState::UnInit)),
        }
    }

    pub fn get_do_check_tx(&self) -> mpsc::Sender<()> {
        self.do_check_tx.clone()
    }

    pub fn get_state_tx(&self) -> broadcast::Sender<MachineState> {
        self.check_state_tx.clone()
    }

    pub async fn serve(mut self) {
        let cmd_tx = self.upper_cmd_tx.clone();
        let cmd_tx2 = self.upper_cmd_tx.clone();

        let state_tx = self.check_state_tx.clone();
        let state_tx2 = self.check_state_tx.clone();
        let state_tx3 = self.check_state_tx.clone();

        let state_clone = self.state.clone();

        let event_tx2 = self.event_tx.clone();
        tokio::spawn(async move {
            SelfCheck::do_check(cmd_tx, state_tx, event_tx2).await;
        });
        tokio::spawn(async move {
            while let Ok(s) = self.check_state_rx.recv().await {
                *state_clone.lock().await = s;
            }
        });

        let event_tx3 = self.event_tx.clone();
        tokio::spawn(async move {
            let mut emergency_stop_stream = event_tx3.emergency_stop_event();
            let mut emergency_cancel_stream = event_tx3.emergency_stop_removed_event();

            tokio::join!(
                async move {
                    while let Some(e) = emergency_cancel_stream.next().await {
                        // re-run self check when emergency stop cancel
                        log::info!("Re-run self-check due to recover from emergency stop");
                        time::sleep(Duration::from_secs(2)).await;
                        let cmd_tx2 = cmd_tx2.clone();
                        let state_tx3 = state_tx3.clone();

                        SelfCheck::do_check(cmd_tx2, state_tx3, event_tx3.clone()).await;
                    }
                },
                async move {
                    while let Some(e) = emergency_stop_stream.next().await {
                        // set machine state to emergency stop
                        log::info!(
                            "get emergency stop signal, set machine state to emergency-stop"
                        );
                        time::sleep(Duration::from_millis(10)).await;
                        state_tx2.send(MachineState::EmergencyStop).unwrap();
                    }
                },
            );
        });

        while self.do_check_rx.recv().await.is_some() {
            // if we are self checking, do not start a new one
            if let MachineState::SelfChecking = *self.state.lock().await {
                continue;
            }
            let cmd_tx = self.upper_cmd_tx.clone();
            let state_tx = self.check_state_tx.clone();
            let x = self.event_tx.clone();
            tokio::spawn(async move {
                SelfCheck::do_check(cmd_tx, state_tx, x).await;
            });
        }
    }

    async fn do_check(
        cmd_tx: mpsc::Sender<UpperCmdMsg>,
        state_tx: broadcast::Sender<MachineState>,
        event_tx: broadcast::Sender<HwResp>,
    ) {
        log::info!("===== Self Check Start ======");
        state_tx.send(MachineState::SelfChecking).unwrap();

        // check power
        log::info!("+++ check power state... +++");
        let power_state = cmd_tx.get_power_state().await;
        match power_state {
            Ok(state) => {
                // turn power on if it is off
                if let Err(e) = SelfCheck::check_power_and_try_power_on(state, &cmd_tx).await {
                    log::error!("check power step failed");
                    state_tx.send(MachineState::Fatal(e.msg)).unwrap();
                    return;
                }
            }
            Err(e) => {
                log::error!("failed to get power state, self-check failed");
                state_tx.send(MachineState::Fatal(e.msg)).unwrap();
                return;
            }
        }
        log::info!("+++ power state check ok +++");

        // make sure tube, detector, motor state is ok
        log::info!("+++ prepare tube... +++");
        if let Err(e) = SelfCheck::try_make_tube_ready(&cmd_tx).await {
            log::error!("make tube ready error:{}, self-check failed", e.msg);
            state_tx.send(MachineState::Fatal(e.msg)).unwrap();
            return;
        }
        log::info!("+++ tube ok +++");

        log::info!("+++ prepare detector... +++");
        if let Err(e) = SelfCheck::try_make_detector_ready(&cmd_tx).await {
            log::error!("make detector ready error:{}, self-check failed", e.msg);
            state_tx.send(MachineState::Fatal(e.msg)).unwrap();
            return;
        }
        log::info!("+++ detector ok +++");

        log::info!("+++ prepare x motor... +++");
        if let Err(e) = SelfCheck::try_make_motor_ready(&cmd_tx, &event_tx, Direction::X).await {
            log::error!("make x motor ready error:{}, self-check failed", e.msg);
            state_tx.send(MachineState::Fatal(e.msg)).unwrap();
            return;
        }
        log::info!("+++ x motor ok +++");

        log::info!("+++ prepare y motor... +++");
        if let Err(e) = SelfCheck::try_make_motor_ready(&cmd_tx, &event_tx, Direction::Y).await {
            log::error!("make y motor ready error:{}, self-check failed", e.msg);
            state_tx.send(MachineState::Fatal(e.msg)).unwrap();
            return;
        }
        log::info!("+++ y motor ok +++");

        state_tx.send(MachineState::Normal).unwrap();
        log::info!("===== Self Check Completed ======");
    }

    async fn check_power_and_try_power_on(
        state: power::PowerState,
        cmd_tx: &mpsc::Sender<UpperCmdMsg>,
    ) -> Result<(), RpConnError> {
        if !state.x_motor_on || !state.y_motor_on {
            cmd_tx.set_motor_power(true).await?;
        }

        if !state.tube_on {
            cmd_tx.set_tube_power(true).await?
        }

        // wait some time and re-check power state, if failed again, return err
        time::sleep(Duration::from_secs(3)).await;
        let power = cmd_tx.get_power_state().await?;
        log::info!("{}", format!("\tpower state {:?}", power));
        if !power.y_motor_on || !power.x_motor_on {
            return Err(RpConnError {
                code: -401,
                msg: "motor power turn-on failed".to_string(),
            });
        }
        if !power.tube_on {
            return Err(RpConnError {
                code: -401,
                msg: "tube power turn-on failed".to_string(),
            });
        }

        Ok(())
    }

    async fn try_make_motor_ready(
        cmd_tx: &mpsc::Sender<UpperCmdMsg>,
        event: &broadcast::Sender<HwResp>,
        direction: motor::Direction,
    ) -> Result<(), RpConnError> {
        // ping motor
        cmd_tx.ping_motor(direction).await?;

        // check state
        let state = cmd_tx.get_motor_state(direction).await?;
        log::info!("\tmotor state: {:?}", state);
        let is_ok = matches!(state.state, motor::ConnectionState::Connected);
        if !is_ok {
            return Err(RpConnError {
                code: -401,
                msg: "motor state is not connected".to_string(),
            });
        }

        // do auto-reset, wait for reset ok event; also need to listen related events in case error occurs during the process
        // todo: do not auto reset during debug
        log::warn!("\tdo not auto reset during debug, do not do this in production");
        // log::info!("\twait motor auto reset...");
        // cmd_tx.motor_auto_reset(direction).await?;
        // let x_reset_done = event.get_x_reset_done_event().map(|e| ());
        // let y_reset_done = event.get_y_reset_done_event().map(|e| ());
        // let mut ok_event = x_reset_done.merge(y_reset_done);
        //
        // let mut emergency_stop = event.emergency_stop_event();
        // let mut x_torque_too_high = event.get_x_torque_too_high_event();
        // let mut y_torque_too_high = event.get_y_torque_too_high_event();
        // let mut x_disconnect = event.get_x_disconnect_event();
        // let mut y_disconnect = event.get_y_disconnect_event();
        // let mut x_fault = event.get_x_fault_event();
        // let mut y_fault = event.get_y_fault_event();
        //
        // tokio::select! {
        //     _ = ok_event.next() => {
        //         log::info!("\tmotor reset done");
        //     },
        //     _ = emergency_stop.next() => {
        //         return Err(RpConnError{code: -401, msg: "emergency stop during auto reset".to_string()});
        //     },
        //     _ = x_torque_too_high.next() => {
        //         return Err(RpConnError{code: -401, msg: "x torque too high during auto reset".to_string()});
        //     },
        //     _ = y_torque_too_high.next() => {
        //         return Err(RpConnError{code: -401, msg: "y torque too high during auto reset".to_string()});
        //     },
        //     _ = x_disconnect.next() => {
        //         return Err(RpConnError{code: -401, msg: "x motor disconnected during auto reset".to_string()});
        //     },
        //     _ = y_disconnect.next() => {
        //         return Err(RpConnError{code: -401, msg: "y motor disconnected during auto reset".to_string()});
        //     },
        //     _ = x_fault.next() => {
        //         return Err(RpConnError{code: -401, msg: "x motor fault during auto reset".to_string()});
        //     },
        //     _ = y_fault.next() => {
        //         return Err(RpConnError{code: -401, msg: "y motor fault during auto reset".to_string()});
        //     },
        //     _ = time::sleep(Duration::from_secs(120)) => {
        //         return Err(RpConnError{code: -401, msg: "motor auto reset timeout".to_string()});
        //     }
        // }

        Ok(())
    }

    async fn try_make_tube_ready(cmd_tx: &mpsc::Sender<UpperCmdMsg>) -> Result<(), RpConnError> {
        // ping tube
        cmd_tx.ping_tube().await?;

        // check state is connected
        let state = cmd_tx.get_tube_state().await?;
        if let tube::TubeConnectionState::NotConnected = state.conn_state {
            return Err(RpConnError {
                code: -401,
                msg: "tube not connected".to_string(),
            });
        }

        Ok(())
    }

    async fn try_make_detector_ready(
        cmd_tx: &mpsc::Sender<UpperCmdMsg>,
    ) -> Result<(), RpConnError> {
        cmd_tx.ping_detector().await?;

        let state = cmd_tx.get_detector_state().await?;
        let is_ok = match state.state {
            DetectorConnState::Disconnected => false,
            DetectorConnState::HangUp => false,
            DetectorConnState::Idle => true,
            DetectorConnState::Busy => true,
        };
        if !is_ok {
            return Err(RpConnError {
                code: -401,
                msg: "detector is not disconnected".to_string(),
            });
        }

        Ok(())
    }
}
