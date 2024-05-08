import {
  DoubleRightOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
} from "@ant-design/icons"
import { scanApiClient } from "@api/scan-api"
import { scanFlowApiClient } from "@api/scan-flow"
import ControlPositionIcon from "@assets/icons/inspect/control-position.svg"
import ScanFinishIcon from "@assets/icons/inspect/scan-finish.svg"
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
import { IsMachineConnectAtom, IsMachineResetAtom } from "@atoms/user-atom.ts"
import { A, AR, D, O, R, pipe } from "@mobily/ts-belt"
import {
  ServerScanStateSchema,
  ServerTableMovingStateSchema,
  TableMovingState,
} from "@schema/protocol/scan-schema.ts"
import style from "@styles/features/inspect/check-control.module.scss"
import { Button, message, Modal } from "antd"
import { AxiosError } from "axios"
import csn from "classnames"
import { deepEqual } from "fast-equals"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
import { distinctUntilChanged } from "rxjs"
import { P, match } from "ts-pattern"
import * as uuid from "uuid"
import { useServerEventsR } from "../../../signalr/server-events-hook.ts"
import { useDebounceCallback } from "usehooks-ts"
import { deviceApiClient } from "@api/devide-api.ts"

const PreScanGroup: FC = () => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const [currentScanStatus] = useAtom(CurrentScanStatusAtom)
  // const [isRequestStatus, setRequestStatus] = useState(false)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const [images, setImages] = useAtom(ImageDataAtom)
  const isMachineConnect = useAtomValue(IsMachineConnectAtom)
  const isMachineReset = useAtomValue(IsMachineResetAtom)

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
    .with("waiting-locating", "scanning", "paused", () => true)
    .otherwise(() => false)

  const isTableMoving = match(tableState)
    .with("auto-positioning", "resetting", () => true)
    .otherwise(() => false)

  const isCurrentScanId = useMemo(() => {
    return currentScanId === selectedScanId
  }, [currentScanId, selectedScanId])

  const onCheckReset = () => {
    match(isMachineReset)
      .with(false, () => {
        Modal.confirm({
          title: "即将进行设备复位",
          width: 560,
          centered: true,
          className: "logoutModalBox resetModalBox",
          content: "注意：执行复位操作前请保证设备周围无人员或障碍物",
          okText: "复位",
          onOk: () => {
            return new Promise((resolve, reject) => {
              setTimeout(() => {
                deviceApiClient
                  .resetTableAndArm(undefined)
                  .then(() => {
                    resolve("复位成功")
                  })
                  .catch(reject)
              }, 2000)
            })
              .then(() => {
                message.success("复位成功，开始扫描！")
                onStart()
              })
              .catch(() => message.error("复位失败，请重试"))
          },
          onCancel: () => {},
        })
      })
      .otherwise(onStart)
  }

  const onStart = async () => {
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
              content: "开始扫描失败，请检查设备",
              duration: 3,
            })
          },
        ),
      )
    } else {
      message.error("扫描模式为空")
    }
  }

  const onStartDebounced = useDebounceCallback(onCheckReset, 300)

  return (
    <>
      <Button
        disabled={isStartScanDisabled || isTableMoving || !isCurrentScanId}
        className={csn(style.btn, style.primary)}
        type="primary"
        size="large"
        icon={<PlayCircleOutlined />}
        onClick={onStartDebounced}
      >
        开始扫描
      </Button>
    </>
  )
}

const ScanningGroup: FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  // const [, setScanStatus] = useAtom(CurrentScanStatusAtom)
  const isCurrentScanId = useMemo(() => {
    return currentScanId === selectedScanId
  }, [currentScanId, selectedScanId])

  const onSuspend = async () => {
    await scanFlowApiClient
      .scanFlowPause(undefined, { params: { scanId: currentScanId } })
      .catch((err) => {
        message.error("暂停扫描错误")
      })
  }

  const onSuspendDebounced = useDebounceCallback(onSuspend, 300)

  return (
    <>
      <Button
        className={csn(style.btn, style.primary)}
        type="primary"
        size="large"
        disabled={!isCurrentScanId}
        icon={<PauseCircleOutlined />}
        onClick={onSuspendDebounced}
      >
        暂停扫描
      </Button>
    </>
  )
}

const ScanPausedGroup: FC = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(CurrentScanStatusAtom)

  const disableWhilePausing = match(scanStatus)
    .with("pausing", () => true)
    .otherwise(() => false)
  const isCurrentScanId = useMemo(() => {
    return currentScanId === selectedScanId
  }, [currentScanId, selectedScanId])

  const onContinue = async () => {
    await scanFlowApiClient
      .scanFlowResume(undefined, { params: { scanId: currentScanId } })
      .catch((err) => {
        message.error("继续扫描错误")
      })
  }

  const onRepositioning = async () => {
    await scanFlowApiClient
      .scanFlowStop(undefined, { params: { scanId: currentScanId } })
      .then(() => setScanStatus("relocating"))
      .catch((err) => {
        message.error("重新定位错误")
      })
  }
  const onFinished = async () => {
    await scanFlowApiClient
      .scanFlowStop(undefined, { params: { scanId: currentScanId } })
      .catch((err) => {
        message.error("完成扫描错误")
      })
  }

  const onContinueDebounced = useDebounceCallback(onContinue, 300)
  const onRepositioningDebounced = useDebounceCallback(onRepositioning, 300)
  const onFinishedDebounced = useDebounceCallback(onFinished, 300)

  return (
    <>
      <Button
        className={csn(style.btn, style.default)}
        type="default"
        size="large"
        icon={<PlayCircleOutlined />}
        disabled={disableWhilePausing || !isCurrentScanId}
        onClick={onContinueDebounced}
      >
        继续扫描
      </Button>

      <Button
        className={csn(style.btn, style.default)}
        type="default"
        size="large"
        icon={<ControlPositionIcon />}
        disabled={!isCurrentScanId}
        onClick={onRepositioningDebounced}
      >
        重新定位
      </Button>

      <Button
        className={csn(style.btn, style.default)}
        type="default"
        size="large"
        disabled={!isCurrentScanId}
        icon={<ScanFinishIcon />}
        onClick={onFinishedDebounced}
      >
        完成扫描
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
              (x) => x === "waiting-locating",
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

  const onRepositioning = async () => {
    await scanFlowApiClient
      .scanFlowStop(undefined, { params: { scanId: currentScanId } })
      .then(() => setScanStatus("relocating"))
      .catch((err) => {
        message.error("重新定位错误")
      })
  }

  const onRepositioningDebounced = useDebounceCallback(onRepositioning, 300)

  return (
    <>
      <Button
        className={csn(style.btn, style.default)}
        disabled={isDisabled || !isCurrentScanId}
        type="default"
        size="large"
        icon={<ControlPositionIcon />}
        onClick={onRepositioningDebounced}
      >
        重新定位
      </Button>

      <Button
        className={csn(style.btn, style.default)}
        type="default"
        size="large"
        icon={<DoubleRightOutlined />}
        disabled={O.isNone(nextScanId) || !isCurrentScanId}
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
          // console.log("server scan state", v.State)
          if (currentScanId === v.ScanId || v.ScanId === uuid.NIL) {
            // console.log("server scan state", v.State)
            match(v.State)
              // .with("waiting-auto-position", () =>
              //   setCurrentStatus("waiting-locating"),
              // )
              // .with("auto-positioning", () => setCurrentStatus("locating"))
              // .with("auto-position-failed", () =>
              //   setCurrentStatus("locating-failed"),
              // )
              .with("waiting-locating", () =>
                setCurrentStatus("waiting-locating"),
              )
              .with("waiting-start-scan", "starting", "start-failed", (v) => {
                if (v === "start-failed") {
                  message.error("开始扫描失败")
                }
                setCurrentStatus("waiting-scanning")
              })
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

  // send auto-position request if in waiting-locating state
  useEffect(() => {
    if (currentScanStatus === "waiting-locating" && currentScanId !== "") {
      scanFlowApiClient
        .startAutoPosition(undefined, { params: { scanId: currentScanId } })
        .catch((e) => {
          message.error("发送自动定位请求失败")
          console.error(e)
        })
    }
  }, [currentScanId, currentScanStatus])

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
      {match(currentScanStatus)
        .with("waiting-locating", "waiting-scanning", "relocating", () => (
          <PreScanGroup />
        ))
        .with("scanning", () => <ScanningGroup />)
        .with("stopping", () => <ScanPausedGroup />)
        .with("pausing", "paused", () => <ScanPausedGroup />)
        .with("succeed", "failed", () => <ScanFinishedGroup />)
        .exhaustive()}
    </div>
  )
}
