use std::sync::Arc;
use std::time::Duration;
use tokio::sync::mpsc::{Receiver, Sender};
use tokio::sync::Mutex;
use tokio::time::sleep;

const ARM_SPEED: f64 = 2.0;

type MsgResp = tokio::sync::oneshot::Sender<i32>;

#[derive(Debug)]
pub enum ArmMsg {
    Move { target: f64, resp_tx: MsgResp },
    Stop { resp_tx: MsgResp },
}

pub struct MockArm {
    position: f64,
    speed: f64,
    is_stop: bool,
    target_pos: f64,
    tx: Sender<ArmMsg>,
}

impl MockArm {
    pub fn new(tx: Sender<ArmMsg>) -> Self {
        Self {
            position: 0.0,
            speed: 0.0,
            is_stop: false,
            target_pos: 0.0,
            tx,
        }
    }

    pub fn current_position(&self) -> f64 {
        self.position
    }

    pub fn current_speed(&self) -> f64 {
        self.speed
    }

    pub async fn serve(arm: Arc<Mutex<MockArm>>, mut rx: Receiver<ArmMsg>) {
        while let Some(msg) = rx.recv().await {
            match msg {
                ArmMsg::Move { target, resp_tx } => {
                    arm.lock().await.is_stop = true;
                    sleep(Duration::from_millis(5)).await;

                    arm.lock().await.is_stop = false;
                    arm.lock().await.target_pos = target;
                    let t1 = arm.clone();

                    tokio::spawn(async move {
                        let speed = match (t1.lock().await.position - target) < 0.0 {
                            true => ARM_SPEED,
                            false => -ARM_SPEED,
                        };
                        t1.lock().await.speed = speed;

                        while t1.lock().await.position != target {
                            if (t1.lock().await.position - target).abs() < ARM_SPEED {
                                t1.lock().await.position = target;
                                break;
                            }

                            if t1.lock().await.is_stop {
                                break;
                            }
                            sleep(Duration::from_millis(5)).await;
                            t1.lock().await.position += speed;
                        }
                        t1.lock().await.speed = 0.0;
                        resp_tx.send(0).unwrap();
                    });
                }
                ArmMsg::Stop { resp_tx } => {
                    arm.lock().await.is_stop = true;
                    resp_tx.send(0).unwrap();
                }
            }
        }
    }

    pub async fn move_to(&self, target: f64) -> i32 {
        let (tx, rx) = tokio::sync::oneshot::channel();
        self.tx
            .send(ArmMsg::Move {
                target,
                resp_tx: tx,
            })
            .await
            .unwrap();
        rx.await.unwrap()
    }

    pub async fn stop(&self) -> i32 {
        let (tx, rx) = tokio::sync::oneshot::channel();
        self.tx.send(ArmMsg::Stop { resp_tx: tx }).await.unwrap();
        rx.await.unwrap()
    }
}
