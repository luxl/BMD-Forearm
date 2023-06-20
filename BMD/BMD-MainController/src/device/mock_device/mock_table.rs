use std::sync::{Arc};
use std::time::Duration;
use tokio::sync::Mutex;
use tokio::sync::mpsc::{Receiver, Sender};
use tokio::time::sleep;

#[derive(Debug)]
pub enum TableMsg {
    Move{target: f32},
    Stop
}

pub struct MockTable{
    position: f32,
    speed: f32,
    is_stop: bool,
    target_pos: f32,
    tx: Sender<TableMsg>,
}
const TABLE_SPEED: f32 = 2.0;

impl MockTable {
    pub fn new(tx: Sender<TableMsg>) -> Self{
        Self{
            position: 0.0,
            speed: 0.0,
            is_stop: false,
            target_pos: 0.0,
            tx,
        }
    }

    pub fn current_position(&self) -> f32 {
        self.position
    }

    pub fn current_speed(&self) -> f32 {
        self.speed
    }

    pub async fn serve(table: Arc<Mutex<MockTable>>, mut rx: Receiver<TableMsg>) {
        while let Some(msg) = rx.recv().await {
            match msg {
                TableMsg::Move {target} => {
                    // stop previous move
                    table.lock().await.is_stop = true;
                    sleep(Duration::from_millis(5)).await;

                    table.lock().await.target_pos = target;
                    table.lock().await.is_stop = false;
                    let t1 = table.clone();

                    tokio::spawn(async move {
                        let speed = match (t1.lock().await.position - target) < 0.0 {
                            true => TABLE_SPEED,
                            false => -TABLE_SPEED
                        };
                        t1.lock().await.speed = speed;
                        let mut new_target = t1.lock().await.target_pos;
                        while t1.lock().await.position != new_target{
                            println!("table position: {}", t1.lock().await.position);
                            if (t1.lock().await.position - new_target).abs() < TABLE_SPEED {
                                t1.lock().await.position = new_target;
                                break;
                            }
                            if t1.lock().await.is_stop {
                                break;
                            }
                            t1.lock().await.position += speed;
                            sleep(Duration::from_millis(5)).await;
                            new_target = t1.lock().await.target_pos;
                        }
                        t1.lock().await.speed = 0.0;
                        println!("last table position: {}", t1.lock().await.position);

                    });
                },
                TableMsg::Stop => {
                    table.lock().await.is_stop = true;
                }
            }
        }
    }

    pub async fn move_to(& self, position: f32) -> i32 {
        self.tx.send(TableMsg::Move { target: position }).await.unwrap();
        0
    }

    pub async fn stop(& self) -> i32 {
        self.tx.send(TableMsg::Stop).await.unwrap();
        0
    }

}