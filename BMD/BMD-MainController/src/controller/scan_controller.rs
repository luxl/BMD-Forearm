use crate::controller::bmd_control::scanning_server::Scanning;
use crate::controller::bmd_control::{
    CancelScanReq, CmdResp, PauseScanReq, RawImageData, ResumeScanReq, RowScanFinished, ScanResult,
    StartScanReq,
};
use crate::device::GrpcRequest;
use crate::hw_comm::RowScanControl;
use async_trait::async_trait;
use bytes::Bytes;
use std::pin::Pin;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::{broadcast, mpsc, Mutex};
use tokio_stream::{wrappers::ReceiverStream, StreamExt};
use tonic::codegen::BoxStream;
use tonic::{Request, Response, Status};

pub struct ScanController {
    cmd_tx: mpsc::Sender<GrpcRequest>,
    scan_exec: ScanExecutor,
    // image_rx: broadcast::Receiver<Bytes>,
    image_tx: broadcast::Sender<Bytes>,
    // row_result_rx: broadcast::Receiver<i32>,
    row_result_tx: broadcast::Sender<RowScanFinished>,
    scan_result_tx: broadcast::Sender<ScanResult>,
}

impl ScanController {
    pub fn new(
        cmd_tx: mpsc::Sender<GrpcRequest>,
        // image_rx: broadcast::Receiver<Bytes>,
        image_tx: broadcast::Sender<Bytes>,
        // row_result_rx: broadcast::Receiver<i32>,
        row_result_tx: broadcast::Sender<RowScanFinished>,
        scan_result_tx: broadcast::Sender<ScanResult>,
    ) -> Self {
        let scan_exec = ScanExecutor::new(cmd_tx.clone());
        Self {
            cmd_tx,
            scan_exec,
            // image_rx,
            image_tx,
            // row_result_rx,
            row_result_tx,
            scan_result_tx,
        }
    }
}

#[async_trait]
impl Scanning for ScanController {
    async fn start_scan(
        &self,
        request: Request<StartScanReq>,
    ) -> Result<Response<CmdResp>, Status> {
        info!("get start scan request");
        let resp = self.scan_exec.start_scan(request.into_inner()).await;
        Ok(Response::new(resp))
    }

    async fn pause_scan(
        &self,
        request: Request<PauseScanReq>,
    ) -> Result<Response<CmdResp>, Status> {
        info!("get pause scan request");
        let resp = self.scan_exec.pause_scan().await;
        Ok(Response::new(resp))
    }

    async fn resume_scan(
        &self,
        request: Request<ResumeScanReq>,
    ) -> Result<Response<CmdResp>, Status> {
        info!("get resume scan request");
        let resp = self.scan_exec.resume_scan().await;
        Ok(Response::new(resp))
    }

    async fn cancel_scan(
        &self,
        request: Request<CancelScanReq>,
    ) -> Result<Response<CmdResp>, Status> {
        info!("get stop scan request");
        let resp = self.scan_exec.stop_scan().await;
        Ok(Response::new(resp))
    }

    // type ImageDataStream = Pin<Box<dyn Stream<Item = Result<RawImageData, Status>> + Send>>;
    type ImageDataStream = BoxStream<RawImageData>;

    async fn image_data(
        &self,
        request: Request<()>,
    ) -> Result<Response<Self::ImageDataStream>, Status> {
        println!("EchoServer::server_streaming_echo");
        println!("\tclient connected from: {:?}", request.remote_addr());
        let mut data_rx = self.image_tx.subscribe();
        let (img_tx, img_rx) = mpsc::channel(8);
        tokio::spawn(async move {
            while let d = data_rx.recv().await.unwrap() {
                match img_tx
                    .send(Result::<_, Status>::Ok(RawImageData { data: d.to_vec() }))
                    .await
                {
                    Ok(_) => {}
                    Err(_) => {
                        break;
                    }
                };
            }
            drop(data_rx);
            println!("client disconnected.");
        });
        let out_img_stream = ReceiverStream::new(img_rx);
        Ok(Response::new(
            Box::pin(out_img_stream) as Self::ImageDataStream
        ))

        // println!("EchoServer::server_streaming_echo");
        // println!("\tclient connected from: {:?}", request.remote_addr());
        // let mut data = bytes::Bytes::new();
        // // data.copy_from_slice(&[1u8, 2u8]);
        //
        //
        //
        // let repeat = std::iter::repeat(RawImageData{
        //     data: [1u8, 2u8, 3u8].to_vec()
        // });
        //
        // let mut stream = Box::pin(tokio_stream::iter(repeat).throttle(Duration::from_millis(200)));
        // let (tx, rx) = mpsc::channel(128);
        //
        // tokio::spawn(async move {
        //     while let Some(item) = stream.next().await {
        //         match tx.send(Result::<_, Status>::Ok(item)).await {
        //             Ok(_) => {
        //                 // item (server response) was queued to be send to client
        //             }
        //             Err(_item) => {
        //                 // output_stream was build from rx and both are dropped
        //                 break;
        //             }
        //         }
        //     }
        //     println!("\tclient disconnected");
        // });
        //
        // let output_stream = ReceiverStream::new(rx);
        //
        // Ok(Response::new(
        //     Box::pin(output_stream) as Self::ImageDataStream
        // ))
    }

    type RowScanResultStream = BoxStream<RowScanFinished>;

    async fn row_scan_result(
        &self,
        request: Request<()>,
    ) -> Result<Response<Self::RowScanResultStream>, Status> {
        let mut row_result_rx = self.row_result_tx.subscribe();
        let (out_row_tx, out_row_rx) = mpsc::channel(2);
        tokio::spawn(async move {
            loop {
                let r = row_result_rx.recv().await.unwrap();
                match out_row_tx.send(Result::<_, Status>::Ok(r)).await {
                    Ok(_) => {}
                    Err(_) => {
                        break;
                    }
                }
            }
        });

        let out_stream = ReceiverStream::new(out_row_rx);
        Ok(Response::new(
            Box::pin(out_stream) as Self::RowScanResultStream
        ))
    }

    type ScanFinishedMessagesStream = BoxStream<ScanResult>;

    async fn scan_finished_messages(
        &self,
        request: Request<()>,
    ) -> Result<Response<Self::ScanFinishedMessagesStream>, Status> {
        let mut result_rx = self.scan_result_tx.subscribe();
        let (tx, rx) = mpsc::channel(1);
        tokio::spawn(async move {
            loop {
                let r = result_rx.recv().await.unwrap();
                match tx.send(Result::<_, Status>::Ok(r)).await {
                    Ok(_) => {}
                    Err(_) => {
                        break;
                    }
                }
            }
        });

        let out_stream = ReceiverStream::new(rx);
        Ok(Response::new(
            Box::pin(out_stream) as Self::ScanFinishedMessagesStream
        ))
    }
}

struct ScanExecutor {
    cmd_tx: mpsc::Sender<GrpcRequest>,
}

impl ScanExecutor {
    pub fn new(cmd_tx: mpsc::Sender<GrpcRequest>) -> Self {
        Self { cmd_tx }
    }

    pub async fn start_scan(&self, req: StartScanReq) -> CmdResp {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.cmd_tx
            .send(GrpcRequest::StartScan {
                width: req.scan_width,
                length: req.scan_length,
                voltage: req.tube_voltage,
                current: req.tube_current,
                speed: req.speed,
                row_gap: req.row_gap,
                scan_id: req.scan_id,
                resp_tx,
            })
            .await
            .unwrap();
        resp_rx.await.unwrap()
    }

    pub async fn pause_scan(&self) -> CmdResp {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.cmd_tx
            .send(GrpcRequest::PauseScan { resp_tx })
            .await
            .unwrap();
        resp_rx.await.unwrap()
    }

    pub async fn resume_scan(&self) -> CmdResp {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.cmd_tx
            .send(GrpcRequest::ResumeScan { resp_tx })
            .await
            .unwrap();
        resp_rx.await.unwrap()
    }

    pub async fn stop_scan(&self) -> CmdResp {
        let (resp_tx, resp_rx) = tokio::sync::oneshot::channel();
        self.cmd_tx
            .send(GrpcRequest::StopScan { resp_tx })
            .await
            .unwrap();
        resp_rx.await.unwrap()
    }
}
