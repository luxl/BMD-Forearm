import {
  DoubleRightOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
} from "@ant-design/icons"
import { cameraApiClient } from "@api/camera-api.ts"
import ControlPositionIcon from "@assets/icons/inspect/control-position.svg"
import { scanApiClient } from "@api/scan-api"
import { scanFlowApiClient } from "@api/scan-flow"
import { IsLoadingMonitorAtom } from "@atoms/control/forearm-qa-atom.ts"
import {
  BedArmMovingStatusAtom,
  CurrentScanIdAtom,
  CurrentScanStatusAtom,
  ImageDataAtom,
  ProtocolDetailsAtom,
  ScanStatus,
  ScanStatusAtom,
  SelectedScanIdAtom,
  getProtocolDetailFromResult,
} from "@atoms/study/protocol-scan-atom"
import { A, AR, D, O, R, pipe } from "@mobily/ts-belt"
import {
  ServerScanStateSchema,
  ServerTableMovingStateSchema,
  TableMovingState,
} from "@schema/protocol/scan-schema.ts"
import { usePrevious } from "ahooks"
import { IsMachineConnectAtom } from "@atoms/user-atom.ts"
import style from "@styles/features/inspect/check-control.module.scss"
import { Button, Switch, message } from "antd"
import { AxiosError } from "axios"
import csn from "classnames"
import { deepEqual } from "fast-equals"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
import { distinctUntilChanged } from "rxjs"
import { P, match } from "ts-pattern"
import * as uuid from "uuid"
import { useServerEventsR } from "../../../signalr/server-events-hook.ts"
import { ButtonType } from "antd/es/button/buttonHelpers"
import { DateTime } from "luxon"
import useTreeSelectStyle from "antd/es/tree-select/style/index"

const PreScanGroup: FC<{ type: ButtonType }> = ({ type }) => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const [currentScanStatus, setCurrentScanStatus] = useAtom(
    CurrentScanStatusAtom,
  )
  const [isRequestStatus, setRequestStatus] = useState(false)
  // const [isRequestStatus, setRequestStatus] = useState(false)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const [images, setImages] = useAtom(ImageDataAtom)
  const isMachineConnect = useAtomValue(IsMachineConnectAtom)

  useEffect(() => {
    setRequestStatus(
      match(currentScanStatus)
        .with(P.union("locating"), () => false)
        .otherwise(() => true),
    )
  }, [currentScanStatus])
  const [tableState, setTableState] = useState<TableMovingState>()
  const serverTableMovingState$ = useServerEventsR(
    "server-table-moving-state",
    ServerTableMovingStateSchema,
  )

  useEffect(() => {
    const s = serverTableMovingState$.subscribe({
      next: (v) => {
        setTableState(v.State)
      },
    })
    return () => s.unsubscribe()
  }, [serverTableMovingState$])

  const isStartScanDisabled = match(currentScanStatus)
    .with("scanning", () => true)
    .otherwise(() => false)

  const isTableMoving = match(tableState)
    .with("resetting", () => true)
    .otherwise(() => false)

  const isCurrentScanId = useMemo(() => {
    return currentScanId === selectedScanId
  }, [currentScanId, selectedScanId])

  return (
    <>
      <Button
        disabled={isStartScanDisabled || isTableMoving || !isCurrentScanId}
        className={csn(style.btn, style.primary)}
        type={type}
        size="large"
        icon={<PlayCircleOutlined />}
        onClick={async () => {
          if (!isMachineConnect) return message.info("设备未连接，无法扫描")
          setImages((prev) => {
            return pipe(prev, D.deleteKey(currentScanId))
          })
          const scan = pipe(
            getProtocolDetailFromResult(protocolDetails),
            O.flatMap((p) =>
              pipe(
                p.scans,
                A.find((s) => s.scan.id === currentScanId),
                O.map((s) => s.scan),
              ),
            ),
          )
          if (scan && scan.scanMode) {
            const updateScan = AR.make(
              scanApiClient.setScan({
                id: scan.id,
                name: scan.name,
                description: scan.description,
                scanType: scan.scanType,
                //todo: UI unit is cm, while backend is mm, need to do transformation
                scanLengthMm: scan.scanLengthMm,
                scanWidthMm: scan.scanWidthMm,
                finalScanModeId: scan.scanMode.id,
              }),
            )

            const s = pipe(
              updateScan,
              AR.flatMap(() =>
                AR.make(
                  scanFlowApiClient.scanFlowStart(undefined, {
                    params: { scanId: currentScanId },
                  }),
                ),
              ),
            )

            const x = await s
            pipe(
              x,
              R.match(
                (_) => {},
                (err) => {
                  message.error({
                    key: "scan_error",
                    content:
                      "开始扫描失败: " + (err as AxiosError).response?.data,
                    duration: 3,
                  })
                },
              ),
            )
          } else {
            setRequestStatus(false)
            message.error("扫描模式为空")
          }
          // 开始扫描关闭监控
          const close = async () => {
            return await cameraApiClient.closeCamera(undefined)
          }
          close().catch((err) => console.log(err))
        }}
      >
        开始扫描
      </Button>
    </>
  )
}

const ScanFinishedGroup: FC = () => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const [currentScanStatus, setScanStatus] = useAtom(CurrentScanStatusAtom)
  const setSelectedScanId = useSetAtom(SelectedScanIdAtom)
  const allScanStatus = useAtomValue(ScanStatusAtom)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const tableState = useAtomValue(BedArmMovingStatusAtom)

  const isDisabled = match([currentScanStatus, tableState])
    .with(["scanning", P.any], () => true)
    .with([P.any, P.union("auto-positioning", "resetting")], () => true)
    .otherwise(() => false)

  const nextScanId = useMemo(() => {
    return pipe(
      getProtocolDetailFromResult(protocolDetails),
      O.flatMap((p) =>
        pipe(
          p.scans,
          A.find((s) =>
            pipe(
              allScanStatus,
              D.get(s.scan.id),
              O.getWithDefault<ScanStatus>("succeed"),
              (x) => x === "locating",
            ),
          ),
        ),
      ),
      O.map((s) => s.scan.id),
    )
  }, [protocolDetails, allScanStatus])

  const isCurrentScanId = useMemo(() => {
    return currentScanId === selectedScanId
  }, [currentScanId, selectedScanId])

  return (
    <>
      <Button
        className={csn(style.btn, style.default)}
        disabled={isDisabled || !isCurrentScanId}
        type="default"
        size="large"
        icon={<ControlPositionIcon />}
        onClick={async () => {
          await scanFlowApiClient
            .scanFlowStop(undefined, { params: { scanId: currentScanId } })
            .then(() => setScanStatus("relocating"))
            .catch((err) => {
              message.error("重新定位错误")
            })
        }}
      >
        重新扫描
      </Button>
    </>
  )
}
const ScanScanningGroup: FC = () => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const [currentScanStatus, setScanStatus] = useAtom(CurrentScanStatusAtom)
  const setSelectedScanId = useSetAtom(SelectedScanIdAtom)
  const allScanStatus = useAtomValue(ScanStatusAtom)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const tableState = useAtomValue(BedArmMovingStatusAtom)

  return (
    <>
      <Button
        className={csn(style.btn, style.default)}
        type="primary"
        size="large"
        icon={<PlayCircleOutlined />}
        onClick={async () => {
          await scanFlowApiClient
            .scanFlowStop(undefined, {
              params: { scanId: selectedScanId },
            })
            .then(() => {
              setScanStatus("relocating")
            })
            .catch(console.log)
        }}
      >
        终止扫描
      </Button>
    </>
  )
}

export const ControlBtns: FC<{}> = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const [currentScanStatus, setCurrentStatus] = useAtom(CurrentScanStatusAtom)
  const [loading, setLoading] = useAtom(IsLoadingMonitorAtom)

  // use backend scan state as our ui state, to make sure they are the same
  const serverStateEvent$ = useServerEventsR(
    "server-scan-state",
    ServerScanStateSchema,
  )
  useEffect(() => {
    const s = serverStateEvent$
      .pipe(distinctUntilChanged((prev, curr) => deepEqual(prev, curr)))
      .subscribe({
        next(v) {
          if (currentScanId === v.ScanId || v.ScanId === uuid.NIL) {
            match(v.State)
              .with("idle", "starting", "start-failed", () =>
                setCurrentStatus("monitor"),
              )
              .with("scanning", () => setCurrentStatus("scanning"))
              .with("succeed", () => setCurrentStatus("succeed"))
              .with("failed", () => setCurrentStatus("failed"))
              .exhaustive()
          }
        },
      })
    return () => s.unsubscribe()
  }, [serverStateEvent$, setCurrentStatus, currentScanId])

  // do message notify
  useEffect(() => {
    match(currentScanStatus)
      .with("succeed", () => message.success("扫描完成"))
      .with("failed", () => message.error("扫描失败"))
  }, [currentScanStatus])

  useEffect(() => {
    setLoading(true)
    return () => {
      setCurrentStatus("monitor")
    }
  }, [])

  return (
    <div className={style.controlBtns}>
      {match(currentScanStatus)
        .with("monitor", "locating", "relocating", () => (
          <PreScanGroup type={"primary"} />
        ))
        .with("scanning", () => <ScanScanningGroup />)
        .with("succeed", "failed", () => <ScanFinishedGroup />)
        .otherwise(() => "")}
      <div className={csn(style.btn, style.camera, "flex a-center")}>
        <div className={style.title}>质控摆位</div>
        <Switch
          size="small"
          defaultChecked
          onChange={(e) => {
            setLoading(e)
          }}
        />
      </div>
    </div>
  )
}
