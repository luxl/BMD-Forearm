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
  CurrentScanIdAtom,
  CurrentScanStatusAtom,
  ProtocolDetailsAtom,
  ScanStatus,
  ScanStatusAtom,
  SelectedScanIdAtom,
  getProtocolDetailFromResult,
  ImageDataAtom,
} from "@atoms/study/protocol-scan-atom"
import { A, AR, D, O, pipe, R } from "@mobily/ts-belt"
import style from "@styles/features/inspect/check-control.module.scss"
import { Button, message } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
import { match } from "ts-pattern"
import { useServerEventsR } from "../../../signalr/server-events-hook.ts"
import { ServerScanStateSchema } from "@schema/protocol/scan-schema.ts"
import { distinctUntilChanged } from "rxjs"
import { deepEqual } from "fast-equals"

const PreScanGroup: FC = () => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  // const [, setScanStatus] = useAtom(CurrentScanStatusAtom)
  const [isRequestStatus, setRequestStatus] = useState(false)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const [images, setImages] = useAtom(ImageDataAtom)

  return (
    <>
      <Button
        disabled={isRequestStatus}
        className={csn(style.btn, style.primary)}
        type="primary"
        size="large"
        icon={<PlayCircleOutlined />}
        onClick={async () => {
          setImages((prev) => {
            return pipe(prev, D.deleteKey(currentScanId))
          })
          setRequestStatus(true)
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
            if (R.isError(x)) {
              message.error("开始扫描失败")
            }
            setRequestStatus(false)
          } else {
            message.error("扫描模式为空")
          }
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
  const [, setScanStatus] = useAtom(CurrentScanStatusAtom)

  return (
    <>
      <Button
        className={csn(style.btn, style.default)}
        type="default"
        size="large"
        icon={<PlayCircleOutlined />}
        onClick={async () => {
          // setScanStatus("scanning")
          await scanFlowApiClient
            .scanFlowResume(undefined, { params: { scanId: currentScanId } })
            .catch((err) => {
              message.error("继续扫描错误")
            })
        }}
      >
        继续扫描
      </Button>

      <Button
        className={csn(style.btn, style.default)}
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
        重新定位
      </Button>

      <Button
        className={csn(style.btn, style.default)}
        type="default"
        size="large"
        icon={<ScanFinishIcon />}
        onClick={async () => {
          // setScanStatus("succeed")
          await scanFlowApiClient
            .scanFlowStop(undefined, { params: { scanId: currentScanId } })
            .catch((err) => {
              message.error("完成扫描错误")
            })
        }}
      >
        完成扫描
      </Button>
    </>
  )
}

const ScanFinishedGroup: FC = () => {
  const [currentScanId, setCurrentScanId] = useAtom(CurrentScanIdAtom)
  const [, setScanStatus] = useAtom(CurrentScanStatusAtom)
  const setSelectedScanId = useSetAtom(SelectedScanIdAtom)
  const allScanStatus = useAtomValue(ScanStatusAtom)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)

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
        icon={<ControlPositionIcon />}
        onClick={async () => {
          // clear current scan image
          // setImages((prev) => {
          //   return pipe(prev, D.deleteKey(currentScanId))
          // })
          // setScanStatus("locating")
          setScanStatus("relocating")
        }}
      >
        重新定位
      </Button>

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
          if (currentScanId === v.ScanId) {
            // console.log("server scan state", v.State)
            match(v.State)
              .with("idle", "starting", "start-failed", () =>
                setCurrentStatus("locating"),
              )
              .with("scanning", () => setCurrentStatus("scanning"))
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

  return (
    <div className={style.controlBtns}>
      {match(currentScanStatus)
        .with("locating", "relocating", () => <PreScanGroup />)
        .with("scanning", () => <ScanningGroup />)
        .with("stopping", () => <ScanPausedGroup />)
        .with("paused", () => <ScanPausedGroup />)
        .with("succeed", "failed", () => <ScanFinishedGroup />)
        .exhaustive()}
    </div>
  )
}
