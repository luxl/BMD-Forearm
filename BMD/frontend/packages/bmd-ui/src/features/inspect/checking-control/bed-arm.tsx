import { scanFlowApiClient } from "@api/scan-flow.ts"
import {
  BedArmMovingStatusAtom,
  CurrentScanIdAtom,
  CurrentScanStatusAtom,
  SelectedScanIdAtom,
} from "@atoms/study/protocol-scan-atom"
import { ServerTableMovingStateSchema } from "@schema/protocol/scan-schema.ts"
import style from "@styles/features/inspect/check-control.module.scss"
import { Button, message } from "antd"
import csn from "classnames"
import { deepEqual } from "fast-equals"
import { useAtom } from "jotai"
import { useAtomValue } from "jotai/react"
import { FC, useEffect, useMemo, useRef } from "react"
import { distinctUntilChanged } from "rxjs"
import { P, match } from "ts-pattern"
import { useServerEventsR } from "../../../signalr/server-events-hook.ts"

export const BedArm: FC<{}> = () => {
  const currentScanId = useAtomValue(CurrentScanIdAtom)
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const [scanStatus, setScanStatus] = useAtom(CurrentScanStatusAtom)
  const scanStatusRef = useRef(scanStatus)
  const currentScanIdRef = useRef(currentScanId)
  const [tableState, setTableState] = useAtom(BedArmMovingStatusAtom)

  const serverTableMovingState$ = useServerEventsR(
    "server-table-moving-state",
    ServerTableMovingStateSchema,
  )

  useEffect(() => {
    scanStatusRef.current = scanStatus
  }, [scanStatus, scanStatusRef])

  useEffect(() => {
    currentScanIdRef.current = currentScanId
  }, [currentScanId])

  useEffect(() => {
    const s = serverTableMovingState$
      .pipe(distinctUntilChanged((prev, curr) => deepEqual(prev, curr)))
      .subscribe({
        next(v) {
          // console.log("table state: ", v.State)
          if (v.ScanId !== currentScanIdRef.current) {
            return
          }
          setTableState(v.State)
          // set scan status to 'waiting-scanning' if it is 'waiting-locating'
          if (
            scanStatusRef.current === "waiting-locating" &&
            v.State === "auto-position-done"
          ) {
            setScanStatus("waiting-scanning")
          }
        },
      })
    return () => s.unsubscribe()
  }, [serverTableMovingState$, scanStatusRef, currentScanIdRef])

  useEffect(() => {
    match(tableState)
      .with("auto-positioning", () => {
        message.loading({
          key: "locating",
          content: "自动定位中，请稍候",
          duration: 0,
        })
      })
      .with("auto-position-done", () => {
        message.destroy("locating")
        message.success("自动定位完成")
      })
      .with("auto-position-failed", () => {
        message.destroy("locating")
        message.error("自动定位失败")
      })
      .with("resetting", () => {
        message.loading({
          key: "resetting",
          content: "复位中，请稍候",
          duration: 0,
        })
      })
      .with("reset-failed", () => {
        message.destroy("resetting")
        message.error("复位失败")
      })
      .with("reset-done", () => {
        message.destroy("resetting")
        message.success("复位完成")
      })
  }, [tableState])

  const isScanning = match(scanStatus)
    .with(P.union("scanning", "paused", "stopping"), () => true)
    .otherwise(() => false)

  const isDisabled = match([tableState, isScanning])
    .with([P._, true], () => true)
    .with([P.union("auto-positioning", "resetting"), false], () => true)
    .otherwise(() => false)

  const isCurrentScanId = useMemo(() => {
    return currentScanId === selectedScanId
  }, [currentScanId, selectedScanId])

  return (
    <div className={style.bedArm}>
      <div className={style.title}>床臂控制</div>
      <div className={csn(style.btns, "flex a-center j-center")}>
        <Button
          className={style.btn}
          disabled={isDisabled || !isCurrentScanId}
          type="text"
          size="large"
          onClick={() => {
            scanFlowApiClient
              .resetTable(undefined, { params: { scanId: currentScanId } })
              .catch((e) => {
                message.error("请求发送失败")
              })
          }}
        >
          复位
        </Button>
        <Button
          className={style.btn}
          disabled={isDisabled || !isCurrentScanId}
          type="text"
          size="large"
          onClick={() => {
            scanFlowApiClient
              .startAutoPosition(undefined, {
                params: { scanId: currentScanId },
              })
              .catch((e) => {
                message.error("请求发送失败")
              })
          }}
        >
          准备
        </Button>
      </div>
    </div>
  )
}
