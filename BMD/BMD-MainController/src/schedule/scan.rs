use crate::controller::bmd_control::CmdResp;
use crate::device::bmd_device::UpperCmdMsg;
use crate::device::GrpcRequest;
use crate::hw_comm::bmd_frames::motor::Direction;
use crate::hw_comm::bmd_frames::{HwResp, RpConnError};
use crate::hw_comm::MotorRawInstructions;
use anyhow::Error;
use tokio::sync::{broadcast, mpsc};

pub struct ScanScheduler {
    grpc_req_tx: mpsc::Sender<GrpcRequest>,
    grpc_req_rx: mpsc::Receiver<GrpcRequest>,
    upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
    event_broadcast_tx: broadcast::Sender<HwResp>,
    data_broadcast_tx: broadcast::Sender<HwResp>,
    pause_scan_tx: broadcast::Sender<()>,
    pause_scan_rx: broadcast::Receiver<()>,
    resume_scan_tx: broadcast::Sender<()>,
    resume_scan_rx: broadcast::Receiver<()>,
    stop_scan_tx: broadcast::Sender<()>,
    stop_scan_rx: broadcast::Receiver<()>,
    scan_state: ScanState,
}

impl ScanScheduler {
    pub fn new(
        upper_cmd_tx: mpsc::Sender<UpperCmdMsg>,
        event_broadcast_tx: broadcast::Sender<HwResp>,
        data_broadcast_tx: broadcast::Sender<HwResp>,
    ) -> Self {
        let (grpc_req_tx, grpc_req_rx) = mpsc::channel(8);
        let (pause_scan_tx, pause_scan_rx) = broadcast::channel(2);
        let (resume_scan_tx, resume_scan_rx) = broadcast::channel(2);
        let (stop_scan_tx, stop_scan_rx) = broadcast::channel(2);
        Self {
            grpc_req_tx,
            grpc_req_rx,
            upper_cmd_tx,
            event_broadcast_tx,
            data_broadcast_tx,
            pause_scan_tx,
            pause_scan_rx,
            resume_scan_tx,
            resume_scan_rx,
            stop_scan_tx,
            stop_scan_rx,
            scan_state: ScanState::Idle,
        }
    }

    pub fn get_grpc_req_tx(&self) -> mpsc::Sender<GrpcRequest> {
        self.grpc_req_tx.clone()
    }

    pub async fn serve(mut self) -> anyhow::Result<()> {
        tokio::spawn(async move {
            tokio::join!(
                async move { while let Ok(r) = self.pause_scan_rx.recv().await {} },
                async move { while let Ok(r) = self.stop_scan_rx.recv().await {} },
                async move { while let Ok(r) = self.resume_scan_rx.recv().await {} },
            );
        });

        while let Some(grpc_req) = self.grpc_req_rx.recv().await {
            match grpc_req {
                GrpcRequest::TableMove {
                    position,
                    speed,
                    resp_tx,
                } => {
                    let r0 = self
                        .upper_cmd_tx
                        .set_motor_position(position, Direction::Y)
                        .await;
                    if let Err(e) = r0 {
                        resp_tx.send(e.into()).unwrap();
                        continue;
                    }

                    let r = self.upper_cmd_tx.set_motor_speed(speed, Direction::Y).await;
                    match r {
                        Ok(()) => {
                            let _ = resp_tx.send(().into());
                        }
                        Err(e) => {
                            resp_tx.send(e.into()).unwrap();
                        }
                    }
                }
                GrpcRequest::TableStop { .. } => {}
                GrpcRequest::ArmMove { .. } => {}
                GrpcRequest::ArmStop { .. } => {}
                GrpcRequest::TubeStartExp { .. } => {}
                GrpcRequest::TubeStopExp { .. } => {}
                GrpcRequest::BeamOpen { .. } => {}
                GrpcRequest::BeamClose { .. } => {}
                GrpcRequest::StartScan {
                    width,
                    length,
                    voltage,
                    current,
                    speed,
                    row_gap,
                    scan_id,
                    resp_tx,
                } => {
                    // do not start scan if we ara in scanning state
                    if self.scan_state.is_scanning() {
                        resp_tx
                            .send(CmdResp {
                                code: -1,
                                desc: "already in scan state, unable to start new scan".to_string(),
                            })
                            .unwrap();
                        continue;
                    }

                    let pause_rx = self.pause_scan_tx.subscribe();
                    let stop_rx = self.stop_scan_tx.subscribe();
                    let resume_rx = self.resume_scan_tx.subscribe();
                    // let (state_tx, mut state_rx) = mpsc::channel(2);
                    // tokio::spawn(async move {
                    //     tokio::join!(async move {
                    //         while let Some(s) = state_rx.recv().await {
                    //             // self.scan_state = s;
                    //         }
                    //     })
                    // });

                    self.upper_cmd_tx
                        .set_motor_position(2.0, Direction::Y)
                        .await
                        .unwrap();
                }
                GrpcRequest::PauseScan { resp_tx } => {
                    self.pause_scan_tx.send(()).unwrap();
                    resp_tx.send(().into()).unwrap();
                }
                GrpcRequest::ResumeScan { resp_tx } => {
                    self.resume_scan_tx.send(()).unwrap();
                    resp_tx.send(().into()).unwrap();
                }
                GrpcRequest::StopScan { resp_tx } => {
                    self.stop_scan_tx.send(()).unwrap();
                    resp_tx.send(().into()).unwrap();
                }
                GrpcRequest::GetStatus { .. } => {}
            }
        }

        Ok(())
    }

    fn do_scan() {}
}

enum ScanState {
    Idle,
    Scanning,
    Paused,
}

impl ScanState {
    pub fn is_scanning(&self) -> bool {
        !matches!(self, ScanState::Idle)
    }
}
