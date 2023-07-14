import { DoubleRightOutlined, PauseCircleOutlined, PlayCircleOutlined } from "@ant-design/icons";
import { scanApiClient } from "@api/scan-api";
import { scanFlowApiClient } from "@api/scan-flow";
import ControlPositionIcon from "@assets/icons/inspect/control-position.svg";
import ScanFinishIcon from "@assets/icons/inspect/scan-finish.svg";
import {
  CurrentScanIdAtom,
  CurrentScanStatusAtom,
  ProtocolDetailsAtom, ScanStatus,
  ScanStatusAtom,
  SelectedScanIdAtom,
  getProtocolDetailFromResult
} from "@atoms/study/protocol-scan-atom";
import {A, AO, D, O, pipe} from "@mobily/ts-belt";
import style from "@styles/features/inspect/check-control.module.scss";
import { Button, message } from "antd";
import csn from "classnames";
import { useAtom, useAtomValue,useSetAtom } from "jotai";
import {FC, useEffect, useMemo, useState} from "react";
import { match } from "ts-pattern";
import {useServerEventsR} from "../../../signalr/server-events-hook.ts";
import {ScanResultSchema} from "@schema/protocol/scan-schema.ts";

const PreScanGroup: FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const [, setScanStatus] = useAtom(CurrentScanStatusAtom)
  const [isRequestStatus, setRequestStatus] = useState(false)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)

  return <>
    <Button disabled={isRequestStatus} className={csn(style.btn, style.primary)} type="primary" size="large" icon={<PlayCircleOutlined />}
      onClick={async () => {
        setRequestStatus(true)
        const scan = pipe(
          getProtocolDetailFromResult(protocolDetails),
          O.flatMap(p => pipe(
            p.scans,
            A.find(s => s.scan.id === currentScanId),
            O.map(s => s.scan)
          )),
        )
        if (scan && scan.scanMode) {
          const updateScan = AO.make(scanApiClient.setScan({
            id: scan.id,
            name: scan.name,
            description: scan.description,
            scanType: scan.scanType,
            scanLengthMm: scan.scanLengthMm,  //todo: UI unit is cm, while backend is mm, need to do transformation
            scanWidthMm: scan.scanWidthMm,
            finalScanModeId: scan.scanMode.id
          }))

          const s = pipe(
            updateScan,
            AO.flatMap(() => AO.make(scanFlowApiClient.scanFlowStart(undefined, { params: { scanId: currentScanId } }))),
          )
          if (AO.isSome(s)) {
            setScanStatus("scanning")
          }else {
            message.error("开始扫描失败")
            setRequestStatus(false)
          }
        }
      }}
    >开始扫描</Button>
  </>
}

const ScanningGroup: FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const [, setScanStatus] = useAtom(CurrentScanStatusAtom)

  return <>
    <Button className={csn(style.btn, style.primary)} type="primary" size="large" icon={<PauseCircleOutlined />}
      onClick={async () => {
        setScanStatus("paused")
        await scanFlowApiClient.scanFlowPause(undefined, { params: { scanId: currentScanId } })
          .catch(err => {
            message.error("暂停扫描错误", err.message)
          })
      }}
    >暂停扫描</Button>
  </>
}

const ScanPausedGroup: FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const [, setScanStatus] = useAtom(CurrentScanStatusAtom)

  return <>
    <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<PlayCircleOutlined />}
      onClick={async () => {
        setScanStatus("scanning")
        await scanFlowApiClient.scanFlowResume(undefined, { params: { scanId: currentScanId } })
          .catch(err => {
            message.error("继续扫描错误", err.message)
          })
      }}
    >继续扫描</Button>

    <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<ControlPositionIcon />}
      onClick={async () => {
        setScanStatus("locating")
        await scanFlowApiClient.scanFlowStop(undefined, { params: { scanId: currentScanId } })
          .catch(err => {
            message.error("重新定位错误", err.message)
          })
      }}
    >重新定位</Button>

    <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<ScanFinishIcon />}
      onClick={async () => {
        setScanStatus("succeed")
        await scanFlowApiClient.scanFlowStop(undefined, { params: { scanId: currentScanId } })
          .catch(err => {
            message.error("完成扫描错误", err.message)
          })
      }}
    >完成扫描</Button>
  </>
}

const ScanFinishedGroup: FC = () => {
  const [, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [, setScanStatus] = useAtom(CurrentScanStatusAtom)
  const setSelectedScanId = useSetAtom(SelectedScanIdAtom)
  const allScanStatus = useAtomValue(ScanStatusAtom)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)

  const nextScanId = useMemo(() => {
    return pipe(
      getProtocolDetailFromResult(protocolDetails),
      O.flatMap(p => pipe(
        p.scans,
        A.find(s =>
          pipe(
            allScanStatus,
            D.get(s.scan.id),
            O.getWithDefault<ScanStatus>("succeed"),
            x => x === "locating")),
      )),
      O.map(s => s.scan.id)
    )
  }, [protocolDetails, allScanStatus])

  return <>
    <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<ControlPositionIcon />}
      onClick={async () => {
        setScanStatus("locating")
      }}
    >重新定位</Button>

    <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<DoubleRightOutlined />}
      disabled={O.isNone(nextScanId)}
      onClick={() => {
        if (O.isSome(nextScanId)) {
          setCurrentScanId(nextScanId)
          setSelectedScanId(nextScanId)
        }
      }}
    >下个扫描</Button>
  </>
}

export const ControlBtns: FC<{}> = () => {
  const [currentScanStatus, setCurrentStatus] = useAtom(CurrentScanStatusAtom)
  const scanResultEvent$ = useServerEventsR("scan-result", ScanResultSchema)
  useEffect(() => {
    const s = scanResultEvent$.subscribe({
      next(r) {
        match(r.Code)
          .with(0, () => setCurrentStatus("succeed"))
          .otherwise(() => setCurrentStatus("failed"))
      }
    })
    return () => s.unsubscribe()
  }, [scanResultEvent$, setCurrentStatus])

  return <div className={style.controlBtns}>
    {
      match(currentScanStatus)
        .with("locating", () => <PreScanGroup />)
        .with("scanning", () => <ScanningGroup />)
        .with("stopping", () => <ScanPausedGroup />)
        .with("paused", () => <ScanPausedGroup />)
        .with("succeed", "failed", () => <ScanFinishedGroup />)
        .exhaustive()
    }
  </div>
}