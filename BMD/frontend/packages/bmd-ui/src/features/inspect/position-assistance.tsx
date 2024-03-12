import {
  CurrentScanStatusAtom,
  ImageData,
  ImageDataAtom,
  ProtocolDetailsAtom,
  ScanStatusAtom,
  SelectedScanIdAtom,
} from "@atoms/study/protocol-scan-atom"
import {
  doubleEnergyImageToImageState,
  tileAffineByScanLength,
} from "@features/image/utils"

import { Monitor } from "@features/control/monitor"
import { ImageState } from "@features/image/base"
import { Viewer } from "@features/image/viewer"
import { A, ADR, D, F, O, pipe } from "@mobily/ts-belt"
import { DoubleEnergyImage } from "@schema/protocol/scan-schema"
import style from "@styles/features/inspect/position-assistance.module.scss"
import { useDebounceEffect } from "ahooks"
import { Empty, Progress, message } from "antd"
import csn from "classnames"
import { vec2 } from "gl-matrix"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useRef, useState } from "react"
import { useRealtimeImage } from "src/signalr/realtime-image-hook"
import { P, match } from "ts-pattern"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { z } from "zod"
import { InspectReconStatusAtom } from "@atoms/forearm-inspect/inspect-atom"

type ScanQueueItem = {
  scanId: string
  type: string
  scanLength: number
}

type LocatingState = "locating" | "relocating" | "others"
export const PositionAssistance: FC<{}> = () => {
  const scanStatus = useAtomValue(ScanStatusAtom)
  const protocolDetails = useAtomValue(ProtocolDetailsAtom)
  const selectedScanId = useAtomValue(SelectedScanIdAtom)

  const setImages = useSetAtom(ImageDataAtom)
  const realTimeImage: DoubleEnergyImage | undefined = useRealtimeImage()

  useEffect(() => {
    console.log("real time image", realTimeImage)
    if (realTimeImage) {
      const realTimeImageTransform =
        doubleEnergyImageToImageState(realTimeImage)
      setImages((prev) =>
        pipe(
          prev,
          realTimeImageTransform.low
            ? D.set<ImageData, string, ImageState>(
                realTimeImage.ScanId,
                realTimeImageTransform.low,
              )
            : F.identity,
          realTimeImageTransform.composition
            ? D.set<ImageData, string, ImageState>(
                realTimeImage.ScanId + "composition",
                realTimeImageTransform.composition,
              )
            : F.identity,
        ),
      )
    }
  }, [realTimeImage])

  const scanItems = match(protocolDetails)
    .with(ADR.CompleteOk(P.select()), (p) => {
      return p.scans.map(
        (s) =>
          ({
            scanId: s.scan.id,
            type: s.scan.scanType,
            scanLength: s.scan.scanLengthMm === 0 ? 1000 : s.scan.scanLengthMm,
          }) as ScanQueueItem,
      )
    })
    .with(ADR.CompleteError(P.select()), (e) => {
      return A.makeEmpty<ScanQueueItem>()
    })
    .otherwise(() => A.makeEmpty<ScanQueueItem>())

  return (
    <>
      {scanItems.map((v, i) => {
        console.log(v.type)
        if (!scanItems) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
        const isShowPositionAssistance = match(scanStatus[v.scanId])
          .with("relocating", "locating", "monitor", (x) => {
            return true
          })
          .otherwise(() => false)

        const locatingState: LocatingState = match(scanStatus[v.scanId])
          .with("locating", (): LocatingState => "locating")
          .with("relocating", (): LocatingState => "relocating")
          .otherwise((): LocatingState => "others")
        return (
          <div key={i} className={v.scanId === selectedScanId ? "" : "hidden"}>
            {isShowPositionAssistance ? (
              <PositionAssistanceItem
                locatingState={locatingState}
                type={v.type}
                scanItem={v}
              />
            ) : (
              <CurrentImage type={v.type} scanItem={v} />
            )}
          </div>
        )
      })}
    </>
  )
}

const backwardScans = ["FullBody", "RightHand", "LeftForearm"]
const inverseCamera = ["RightHand", "LeftForearm"]
const PositionAssistanceItem: FC<{
  locatingState: "locating" | "relocating" | "others"
  type: string | null
  scanItem: ScanQueueItem
}> = ({ locatingState, type, scanItem }) => {
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const [refreshConcern, setRefreshConcern] = useState(0)

  // TODO: distinctUntilChanged
  const images = useAtomValue(ImageDataAtom)
  const image = pipe(images, D.get(scanItem.scanId), O.toUndefined)

  useDebounceEffect(
    () => {
      if (selectedScanId === scanItem.scanId) {
        setRefreshConcern((r) => r + 1)
      }
    },
    [selectedScanId],
    { wait: 96 },
  )
  const tileAffine = useMemo(() => {
    if (!!image && !!scanItem.scanLength) {
      return tileAffineByScanLength(image.meta, scanItem.scanLength)
    } else {
      return undefined
    }
  }, [scanItem.scanLength, image, locatingState])
  const initialCameraScale = useMemo(
    () =>
      match(locatingState)
        .with("relocating", () => vec2.fromValues(2, 2))
        .otherwise(() => vec2.fromValues(1.0, 1.0)),
    [locatingState],
  )

  return (
    <div className={style.main}>
      <div className={style.theme}> 定位辅助</div>
      <div className={csn(style.tabs)}>
        <div className={csn(style.title, "flex a-center")}>
          <div className={csn(style.tab, style.active)}>监视器</div>
        </div>
        <div className={style.img}>
          <div>
            <MonitorModule />
          </div>
        </div>
      </div>
    </div>
  )
}

const ReconStateSchema = z.object({
  Kind: z.enum(["ERROR", "OK"]),
})
const CurrentImage: FC<{
  type: string | null
  scanItem: ScanQueueItem
}> = ({ type, scanItem }) => {
  const [refreshConcern, setRefreshConcern] = useState(0)
  // TODO: distinctUntilChanged
  const images = useAtomValue(ImageDataAtom)
  const image = pipe(images, D.get(scanItem.scanId), O.toUndefined)
  const scanStatus = useAtomValue(ScanStatusAtom)
  const currentScanId = useAtomValue(SelectedScanIdAtom)
  const [percent, setPercent] = useState(0)
  const time = useRef<NodeJS.Timeout | null>(null)
  const currentScanStatus = useAtomValue(CurrentScanStatusAtom)
  const [reconStatus, setReconStatus] = useAtom(InspectReconStatusAtom)
  const reconState$ = useServerEventsR("recon.state", ReconStateSchema)

  useEffect(() => {
    const s = reconState$.subscribe({
      next(v) {
        match(v)
          .with({ Kind: "ERROR" }, () => {
            message.error("重建失败")
            setReconStatus("failed")
          })
          .with({ Kind: "OK" }, () => {
            setReconStatus("success")
          })
          .otherwise(() => {})
      },
    })
    return () => {
      s.unsubscribe()
    }
  }, [reconState$])

  const tileAffine = useMemo(() => {
    if (!!image && !!scanItem) {
      return tileAffineByScanLength(image.meta, scanItem.scanLength)
    } else {
      return undefined
    }
  }, [scanItem, image])

  useEffect(() => {
    let count = 0
    match([scanStatus[currentScanId], reconStatus])
      .with(["scanning", P._], (x) => {
        time.current = setInterval(() => {
          if (count < 99) {
            setPercent((prev) => prev + 1)
            count++
          } else {
            time.current && clearInterval(time.current)
          }
        }, 190)
      })
      .with(["failed", P._], ["succeed", "failed"], () => {
        setPercent(100)
        time.current && clearInterval(time.current)
      })
      .with(["succeed", "success"], () => {
        setPercent(100)
        time.current && clearInterval(time.current)
      })
      .otherwise(() => {
        // time.current && clearInterval(time.current)
      })
  }, [scanStatus, currentScanId, reconStatus])

  useEffect(() => {
    return () => {
      setReconStatus("default")
    }
  }, [])

  return (
    <div className={csn(style.main, style.currentImg)}>
      <div className={style.theme}>当前影像</div>
      <div className={style.img}>
        <div>
          {tileAffine ? (
            <Viewer
              tileId={scanItem.scanId}
              image={image}
              tileAffine={tileAffine}
              refreshConcern={refreshConcern}
              tileEnableOptions={{}}
            />
          ) : (
            <div className={style.processBox}>
              <Progress
                className={style.process}
                status={
                  currentScanStatus === "failed" || reconStatus === "failed"
                    ? "exception"
                    : "active"
                }
                percent={percent}
                size={[492, 20]}
              />
              <div className={style.desc}>
                {match([currentScanStatus, reconStatus])
                  .with(
                    ["scanning", P._],
                    ["succeed", "default"],
                    () => " 图像采集中，请稍后...",
                  )
                  .with(["succeed", "success"], () => "采集完成")
                  .with(["succeed", "failed"], () => "重建失败")
                  .with(["failed", P._], () => "采集失败")
                  .otherwise(() => "")}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const MonitorModule: FC<{}> = ({}) => {
  return (
    <div className={style.sketchMap}>
      <Monitor />
    </div>
  )
}
