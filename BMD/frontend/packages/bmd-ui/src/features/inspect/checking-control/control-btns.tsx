import { DoubleRightOutlined, PauseCircleOutlined, PlayCircleOutlined } from "@ant-design/icons";
import { scanFlowApiClient } from "@api/scan-flow";
import ControlPositionIcon from "@assets/icons/inspect/control-position.svg";
import ScanFinishIcon from "@assets/icons/inspect/scan-finish.svg";
import {
  CurrentScanIdAtom,
  CurrentScanStatusAtom, getProtocolDetailFromResult,
  ProtocolDetailsAtom, ScanStatus,
  ScanStatusAtom
} from "@atoms/study/protocol-scan-atom";
import { scanStatus } from "@schema/protocol/protocol-schema";
import style from "@styles/features/inspect/check-control.module.scss";
import { Button } from "antd";
import csn from "classnames";
import {useAtom, useAtomValue} from "jotai";
import {FC, useEffect, useMemo, useState} from "react";
import { match } from "ts-pattern";
import {A, D, O, pipe} from "@mobily/ts-belt";

const PreScanGroup:FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(CurrentScanStatusAtom)

  return <>
    <Button className={csn(style.btn, style.primary)} type="primary" size="large" icon={<PlayCircleOutlined />}
            onClick={async () => {
              setScanStatus("scanning")
            }}
    >开始扫描</Button>
  </>
}

const ScanningGroup: FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(CurrentScanStatusAtom)

  return <>
    <Button className={csn(style.btn, style.primary)} type="primary" size="large" icon={<PauseCircleOutlined />}
            onClick={async () => {
              setScanStatus("paused")
            }}
    >暂停扫描</Button>
  </>
}

const ScanPausedGroup: FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(CurrentScanStatusAtom)

  return <>
    <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<PlayCircleOutlined />}
            onClick={async () => {
              setScanStatus("scanning")
            }}
    >继续扫描</Button>

    <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<ControlPositionIcon />}
            onClick={async () => {
              setScanStatus("locating")
            }}
    >重新定位</Button>

    <Button className={csn(style.btn, style.default)} type="default" size="large" icon={<ScanFinishIcon />}
            onClick={async () => {
              setScanStatus("succeed")
            }}
    >完成扫描</Button>
  </>
}

const ScanFinishedGroup: FC = () => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(CurrentScanStatusAtom)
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
              x => x ==="locating")),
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
              }
            }}
    >下个扫描</Button>
  </>
}

export const ControlBtns: FC<{}> = () => {
  const currentScanStatus = useAtomValue(CurrentScanStatusAtom)

  return <div className={style.controlBtns}>
    {
      match(currentScanStatus)
        .with("locating", () => <PreScanGroup/>)
        .with("scanning", () => <ScanningGroup/>)
        .with("stopping", () => <ScanPausedGroup/>)
        .with("paused", () => <ScanPausedGroup/>)
        .with("succeed", "failed", () => <ScanFinishedGroup/>)
        .exhaustive()
    }
  </div>
}