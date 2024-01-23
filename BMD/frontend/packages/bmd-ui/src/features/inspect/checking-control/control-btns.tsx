import {
  DoubleRightOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
} from "@ant-design/icons"
import { cameraApiClient } from "@api/camera-api.ts"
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
import style from "@styles/features/inspect/check-control.module.scss"
import { Button, message } from "antd"
import { ButtonType } from "antd/es/button/buttonHelpers"
import csn from "classnames"
import { deepEqual } from "fast-equals"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
import {
  ServerScanStateSchema,
  ServerTableMovingStateSchema,
  TableMovingState,
} from "@schema/protocol/scan-schema.ts"
import { distinctUntilChanged } from "rxjs"
import { P, match } from "ts-pattern"
import * as uuid from "uuid"
import { useServerEventsR } from "../../../signalr/server-events-hook.ts"
import { usePrevious } from "ahooks"
import { IsMachineConnectAtom } from "@atoms/user-atom.ts"
import { AxiosError } from "axios"
import { next } from "million/compiler"

const PreScanGroup: FC<{ type: ButtonType }> = ({ type }) => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [currentScanStatus] = useAtom(CurrentScanStatusAtom)
  const [isRequestStatus, setRequestStatus] = useState(false)
  // const [isRequestStatus, setRequestStatus] = useState(false)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const [images, setImages] = useAtom(ImageDataAtom)
  const [loading, setLoading] = useAtom(IsLoadingMonitorAtom)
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
    .with("locating", "scanning", "paused", () => true)
    .otherwise(() => false)

  const isTableMoving = match(tableState)
    .with("auto-positioning", "resetting", () => true)
    .otherwise(() => false)

  return (
    <>
      <Button
        disabled={isStartScanDisabled || isTableMoving}
        className={csn(style.btn, style.primary)}
        type={type}
        size="large"
        icon={<PlayCircleOutlined />}
        onClick={async () => {
          setLoading(false)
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
                scanLengthMm: match(scan?.scanType)
                  .with("SmallAnimal", () => {
                    return match(scan?.scanMode?.name)
                      .with("Thin", () => 758)
                      .with("Normal", () => 1011)
                      .with("Fat", () => 1847)
                      .otherwise(() => 0)
                  })
                  .otherwise(() => scan.scanLengthMm),
                scanWidthMm: match(scan?.scanType)
                  .with("SmallAnimal", () => {
                    return match(scan?.scanMode?.name)
                      .with("Thin", () => 250)
                      .with("Normal", () => 400)
                      .with("Fat", () => 653)
                      .otherwise(() => 0)
                  })
                  .otherwise(() => scan.scanWidthMm),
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

const ScanningGroup: FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  // const [, setScanStatus] = useAtom(CurrentScanStatusAtom)

  return (
    <>
      <Button
        className={csn(style.btn, style.primary)}
        type="primary"
        size="large"
        icon={<PauseCircleOutlined />}
        onClick={async () => {
          // setScanStatus("paused")
          await scanFlowApiClient
            .scanFlowPause(undefined, { params: { scanId: currentScanId } })
            .catch((err) => {
              message.error("暂停扫描错误")
            })
        }}
      >
        暂停扫描
      </Button>
    </>
  )
}

const ScanPausedGroup: FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(CurrentScanStatusAtom)

  const disableWhilePausing = match(scanStatus)
    .with("pausing", () => true)
    .otherwise(() => false)

  return (
    <>
      <Button
        className={csn(style.btn, style.primary)}
        type="primary"
        size="large"
        icon={<PlayCircleOutlined />}
        disabled={disableWhilePausing}
        onClick={async () => {
          await scanFlowApiClient
            .scanFlowResume(undefined, { params: { scanId: currentScanId } })
            .catch((err) => {
              message.error("继续扫描错误")
            })
        }}
      >
        继续扫描
      </Button>
    </>
  )
}

const ScanFinishedGroup: FC = () => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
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
  return (
    <>
      <Button
        className={csn(style.btn, style.default)}
        type="default"
        size="large"
        icon={<DoubleRightOutlined />}
        disabled={O.isNone(nextScanId)}
        onClick={() => {
          if (O.isSome(nextScanId)) {
            setCurrentScanId(nextScanId)
            setSelectedScanId(nextScanId)
          }
        }}
      >
        下个扫描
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
          console.log("server scan state", v.State)
          if (currentScanId === v.ScanId || v.ScanId === uuid.NIL) {
            // console.log("server scan state", v.State)
            match(v.State)
              .with("idle", "starting", "start-failed", () =>
                setCurrentStatus("locating"),
              )
              .with("scanning", () => setCurrentStatus("scanning"))
              .with("pausing", () => setCurrentStatus("pausing"))
              .with("paused", () => setCurrentStatus("paused"))
              .with("waiting-stop", () => setCurrentStatus("stopping"))
              .with("succeed", () => setCurrentStatus("succeed"))
              .with("failed", () => setCurrentStatus("failed"))
              .exhaustive()
          }
        },
      })
    return () => s.unsubscribe()
  }, [serverStateEvent$, setCurrentStatus, currentScanId])

  useEffect(() => {
    match(currentScanStatus)
      .with("pausing", () =>
        message.loading({
          key: "pausing",
          content: "扫描暂停中，请稍候",
          duration: 0,
        }),
      )
      .otherwise(() => message.destroy("pausing"))
  }, [currentScanStatus])

  // do message notify
  useEffect(() => {
    match(currentScanStatus)
      .with("paused", () => message.success("已暂停"))
      .with("succeed", () => message.success("扫描完成"))
      .with("failed", () => message.error("扫描失败"))
  }, [currentScanStatus])

  return (
    <div className={style.controlBtns}>
      <Button
        className={csn(style.btn, style.primary)}
        type={"primary"}
        size="large"
        icon={<PlayCircleOutlined />}
        disabled={match(currentScanStatus)
          .with(P.union("locating", "relocating"), () => false)
          .otherwise(() => true)}
        onClick={() => {
          setLoading(true)
          const open = async () => {
            return await cameraApiClient.openCamera(undefined)
          }
          open().catch((err) => console.log(err))
        }}
      >
        监控摆位
      </Button>
      {match(currentScanStatus)
        .with("locating", "relocating", () => <PreScanGroup type={"primary"} />)
        .with("scanning", () => <ScanningGroup />)
        .with("stopping", () => <ScanPausedGroup />)
        .with("pausing", "paused", () => <ScanPausedGroup />)
        .with("succeed", "failed", () => <ScanFinishedGroup />)
        .exhaustive()}
    </div>
  )
}
