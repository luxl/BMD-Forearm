use crate::controller::bmd_control::CmdResp;
use crate::hw_comm::bmd_frames::motor::EventYStableSpeedMoveDone;
use crate::hw_comm::bmd_frames::pc::PcConnLostEvent;
use crate::hw_comm::bmd_frames::{detector, motor, pc, power, tube, HwResp, RpConnError};
use crate::hw_comm::{DetectorEvents, MotorEvents, PcConnLostEvents, PowerEvents, TubeEvents};
use async_trait::async_trait;
use futures_core::Stream;
use std::fmt::Debug;
use std::pin::Pin;
use tokio::sync::{broadcast, mpsc};
use tokio_stream::wrappers::{BroadcastStream, ReceiverStream};
use tokio_stream::StreamExt;

pub mod hw_id;
pub mod log_guard;
pub mod scan;
pub mod self_check;
pub mod shutdown;
pub mod status_watcher;

impl From<()> for CmdResp {
    fn from(_value: ()) -> Self {
        Self {
            code: 0,
            desc: "success".to_string(),
        }
    }
}

impl From<RpConnError> for CmdResp {
    fn from(value: RpConnError) -> Self {
        Self {
            code: value.code,
            desc: value.msg,
        }
    }
}

fn map_event<T>(tx: &broadcast::Sender<HwResp>) -> mpsc::Receiver<T>
where
    T: TryFrom<HwResp, Error = RpConnError> + Debug + Send + 'static,
{
    let recv = tx.subscribe();
    let reached_stream = BroadcastStream::new(recv);
    let (tx, rx) = mpsc::channel::<T>(2);
    tokio::spawn(async move {
        let mut x = reached_stream
            .map(|e| -> Option<T> {
                if let Ok(resp) = e {
                    let event: Result<T, RpConnError> = resp.try_into();
                    return match event {
                        Ok(v) => {
                            log::info!("map_event to {:?}", v);
                            Some(v)
                        }
                        Err(_) => None,
                    };
                }

                None
            })
            .filter(|o| Option::is_some(o));
        while let Some(v) = x.next().await {
            if let Some(vv) = v {
                log::info!("event: {:?}", vv);
                let r = tx.send(vv).await;
                if let Err(e) = r {
                    return;
                }
            }
        }
    });
    rx
}

#[async_trait]
impl TubeEvents for broadcast::Sender<HwResp> {
    fn tube_connected_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = tube::EventTubeConnected> + Send + 'static>> {
        let rx = map_event::<tube::EventTubeConnected>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn tube_disconnected_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = tube::EventConnLost> + Send + 'static>> {
        let rx = map_event::<tube::EventConnLost>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn tube_unable_connect_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = tube::EventUnableConnect> + Send + 'static>> {
        let rx = map_event::<tube::EventUnableConnect>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn tube_runtime_error_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = tube::EventRuntimeError> + Send + 'static>> {
        let rx = map_event::<tube::EventRuntimeError>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn tube_fatal_error_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = tube::EventTubeErr> + Send + 'static>> {
        let rx = map_event::<tube::EventTubeErr>(self);
        Box::pin(ReceiverStream::new(rx))
    }
}

impl DetectorEvents for broadcast::Sender<HwResp> {
    fn detector_connected_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = detector::EventConnected> + Send + 'static>> {
        let rx = map_event::<detector::EventConnected>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn detector_disconnected_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = detector::ErrConnLost> + Send + 'static>> {
        let rx = map_event::<detector::ErrConnLost>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn detector_acquisition_done(
        &self,
    ) -> Pin<Box<dyn Stream<Item = detector::EventScanDone> + Send + 'static>> {
        let rx = map_event::<detector::EventScanDone>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn detector_acquisition_aborted(
        &self,
    ) -> Pin<Box<dyn Stream<Item = detector::EventScanAborted> + Send + 'static>> {
        let rx = map_event::<detector::EventScanAborted>(self);
        Box::pin(ReceiverStream::new(rx))
    }
}

#[async_trait]
impl MotorEvents for broadcast::Sender<HwResp> {
    fn get_x_position_reached_event(
        &self,
    ) -> Pin<Box<dyn tokio_stream::Stream<Item = motor::EventXPositionReached> + Send + 'static>>
    {
        let rx = map_event::<motor::EventXPositionReached>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_y_position_reached_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventYPositionReached> + Send + 'static>> {
        let rx = map_event::<motor::EventYPositionReached>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_x_stable_speed_move_done_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventXStableSpeedMoveDone> + Send + 'static>> {
        let rx = map_event::<motor::EventXStableSpeedMoveDone>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_y_stable_speed_move_done_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = EventYStableSpeedMoveDone> + Send + 'static>> {
        let rx = map_event::<motor::EventYStableSpeedMoveDone>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_x_position_unreachable_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventXPositionUnreachable> + Send + 'static>> {
        let rx = map_event::<motor::EventXPositionUnreachable>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_y_position_unreachable_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventYPositionUnreachable> + Send + 'static>> {
        let rx = map_event::<motor::EventYPositionUnreachable>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    // fn get_x_torque_too_high_event(
    //     &self,
    // ) -> Pin<Box<dyn Stream<Item = motor::EventXTorqueTooHigh> + Send + 'static>> {
    //     let rx = map_event::<motor::EventXTorqueTooHigh>(self);
    //     Box::pin(ReceiverStream::new(rx))
    // }
    //
    // fn get_y_torque_too_high_event(
    //     &self,
    // ) -> Pin<Box<dyn Stream<Item = motor::EventYTorqueTooHigh> + Send + 'static>> {
    //     let rx = map_event::<motor::EventYTorqueTooHigh>(self);
    //     Box::pin(ReceiverStream::new(rx))
    // }

    fn get_x_reset_done_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventXResetDone> + Send + 'static>> {
        let rx = map_event::<motor::EventXResetDone>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_y_reset_done_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventYResetDone> + Send + 'static>> {
        let rx = map_event::<motor::EventYResetDone>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_x_connected_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventXConnected> + Send + 'static>> {
        let rx = map_event::<motor::EventXConnected>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_y_connected_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventYConnected> + Send + 'static>> {
        let rx = map_event::<motor::EventYConnected>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_x_disconnect_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventXDisconnect> + Send + 'static>> {
        let rx = map_event::<motor::EventXDisconnect>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_y_disconnect_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventYDisconnect> + Send + 'static>> {
        let rx = map_event::<motor::EventYDisconnect>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_x_fault_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventXFault> + Send + 'static>> {
        let rx = map_event::<motor::EventXFault>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn get_y_fault_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = motor::EventYFault> + Send + 'static>> {
        let rx = map_event::<motor::EventYFault>(self);
        Box::pin(ReceiverStream::new(rx))
    }
}

impl PowerEvents for broadcast::Sender<HwResp> {
    fn emergency_stop_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = power::EventEmergencyStop> + Send + 'static>> {
        let rx = map_event::<power::EventEmergencyStop>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn emergency_stop_removed_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = power::EventEmergencyStopCancel> + Send + 'static>> {
        let rx = map_event::<power::EventEmergencyStopCancel>(self);
        Box::pin(ReceiverStream::new(rx))
    }

    fn laser_state_event(
        &self,
    ) -> Pin<Box<dyn Stream<Item = power::EventLaserState> + Send + 'static>> {
        let rx = map_event::<power::EventLaserState>(self);
        Box::pin(ReceiverStream::new(rx))
    }
}

impl PcConnLostEvents for broadcast::Sender<HwResp> {
    fn pc_conn_lost_events(
        &self,
    ) -> Pin<Box<dyn Stream<Item = pc::PcConnLostEvent> + Send + 'static>> {
        let rx = map_event::<PcConnLostEvent>(self);
        Box::pin(ReceiverStream::new(rx))
    }
}
