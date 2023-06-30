import { DoubleRightOutlined, PauseCircleOutlined, PlayCircleOutlined } from "@ant-design/icons";
import { scanFlowApiClient } from "@api/scan-flow";
import ControlPositionIcon from "@assets/icons/inspect/control-position.svg";
import ScanFinishIcon from "@assets/icons/inspect/scan-finish.svg";
import { CurrentScanIdAtom, ScanStatusAtom } from "@atoms/study/protocol-scan-atom";
import { scanStatus } from "@schema/protocol/protocol-schema";
import style from "@styles/features/inspect/check-control.module.scss";
import { Button } from "antd";
import csn from "classnames";
import { useAtom } from "jotai";
import { FC, useEffect, useState } from "react";
import { match } from "ts-pattern";


export const ControlBtns: FC<{}> = () => {
  const [status, setStatus] = useState<scanStatus>("locating")
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(ScanStatusAtom)

  useEffect(() => {
    match([scanStatus[currentScanId]])
      .with(["locating"], () => setStatus("locating"))
      .with(["scanning"], () => setStatus("scanning"))
      .with(["scan-paused"], () => setStatus("scan-paused"))
      .with(["succeed"], () => setStatus("succeed"))
      .with(["failed"], () => setStatus("failed"))
      .otherwise(() => false)
  }, [scanStatus, currentScanId])

  return <div className={style.controlBtns}>
    {status === "locating" ?
      <Button className={csn(style.btn, style.primary)} type="primary" size="large" icon={<PlayCircleOutlined />}
        onClick={async () => {
          await scanFlowApiClient.scanFlowStart(undefined, { params: { scanId: currentScanId } })
            .then(() => {
              scanStatus[currentScanId] = "scanning"
              setScanStatus(Object.assign({}, scanStatus))
            })
            .catch((err: any) => console.log(err.message))
        }}
      >开始扫描</Button> : ""}

    {status === "scanning" ?
      <Button className={csn(style.btn, style.primary)} type="primary" size="large" icon={<PauseCircleOutlined />}
        onClick={async () => {
          await scanFlowApiClient.scanFlowPause(undefined, { params: { scanId: currentScanId } })
            .then(() => {
              scanStatus[currentScanId] = "scan-paused"
              setScanStatus(Object.assign({}, scanStatus))
            })
            .catch((err: any) => console.log(err.message))
        }}
      >暂停扫描</Button> : ""}

    {status === "scan-paused" ?
      <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<PlayCircleOutlined />}
        onClick={async () => {
          await scanFlowApiClient.scanFlowResume(undefined, { params: { scanId: currentScanId } })
            .then(() => {
              scanStatus[currentScanId] = "scanning"
              setScanStatus(Object.assign({}, scanStatus))
            })
            .catch((err: any) => console.log(err.message))
        }}
      >继续扫描</Button> : ""}

    {status === "scan-paused" || status === "succeed" || status === "failed"
      ?
      <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<ControlPositionIcon />}
        onClick={async () => {
          if (scanStatus[currentScanId] !== "locating") {
            await scanFlowApiClient.scanFlowStop(undefined, { params: { scanId: currentScanId } })
              .then(() => {
                scanStatus[currentScanId] = "locating"
                setScanStatus(Object.assign({}, scanStatus))
              })
              .catch((err: any) => console.log(err.message))
          }
        }}
      >重新定位</Button> : ""}

    {status === "scan-paused" ?
      <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<ScanFinishIcon />}
        onClick={async () => {
          if (scanStatus[currentScanId] !== "locating") {
            await scanFlowApiClient.scanFlowStop(undefined, { params: { scanId: currentScanId } })
              .then(() => {
                // 扫描成功或失败
                scanStatus[currentScanId] = "succeed"
                setScanStatus(Object.assign({}, scanStatus))
              })
              .catch((err: any) => console.log(err.message))
          }
        }}
      >完成扫描</Button> : ""}

    {status === "succeed" || status === "failed" ?
      <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<DoubleRightOutlined />}
        onClick={() => {
          console.log("下个扫描")
        }}
      >下个扫描</Button> : ""}
  </div>
}