import {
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

import { ImageState } from "@features/image/base"
import { Viewer } from "@features/image/viewer"
import { A, ADR, D, O, pipe } from "@mobily/ts-belt"
import { DoubleEnergyImage } from "@schema/protocol/scan-schema"
import style from "@styles/features/inspect/position-assistance.module.scss"
import { useDebounceEffect } from "ahooks"
import { Empty, Progress } from "antd"
import csn from "classnames"
import { vec2 } from "gl-matrix"
import { useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useRef, useState } from "react"
import { useRealtimeImage } from "src/signalr/realtime-image-hook"
import { P, match } from "ts-pattern"
import { Monitor } from "@features/control/monitor"
import { CurrentAnalysisScanIdAtom } from "@atoms/analysis/analysis-atom"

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
    if (realTimeImage) {
      const realTimeImageTransform =
        doubleEnergyImageToImageState(realTimeImage)
      setImages((prev) =>
        pipe(
          prev,
          D.set<ImageData, string, ImageState>(
            realTimeImage.ScanId,
            realTimeImageTransform.bmd,
          ),
          D.set<ImageData, string, ImageState>(
            realTimeImage.ScanId + "composition",
            realTimeImageTransform.composition,
          ),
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
const PositionAssistanceItem: FC<{
  locatingState: "locating" | "relocating" | "others"
  type: string | null
  scanItem: ScanQueueItem
}> = ({ locatingState, type, scanItem }) => {
  const [tabKey, setTabKey] = useState<"image" | "monitor">("monitor")
  const selectedScanId = useAtomValue(SelectedScanIdAtom)
  const [refreshConcern, setRefreshConcern] = useState(0)

  // TODO: distinctUntilChanged
  const images = useAtomValue(ImageDataAtom)
  const image = pipe(images, D.get(scanItem.scanId), O.toUndefined)

  useDebounceEffect(
    () => {
      if (tabKey === "image") {
        setRefreshConcern((r) => r + 1)
      }
    },
    [tabKey],
    { wait: 96 },
  )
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

  useEffect(() => {
    match(locatingState)
      .with(P.union("relocating"), () => setTabKey("image"))
      .otherwise(() => setTabKey("monitor"))
  }, [locatingState])

  return (
    <div className={style.main}>
      <div className={style.theme}> 定位辅助</div>
      <div className={csn(style.tabs)}>
        <div className={csn(style.title, "flex a-center")}>
          <div
            className={csn(style.tab, tabKey === "monitor" ? style.active : "")}
            onClick={() => setTabKey("monitor")}
          >
            监视器
          </div>
          <div
            className={csn(style.tab, tabKey === "image" ? style.active : "")}
            onClick={() => setTabKey("image")}
          >
            图像
          </div>
        </div>
        <div className={style.img}>
          <div
            className={style.positionImg}
            style={{ display: tabKey === "image" ? "" : "none" }}
          >
            <Viewer
              tileId={scanItem.scanId}
              image={image}
              tileAffine={tileAffine}
              refreshConcern={refreshConcern}
              initialCameraScale={initialCameraScale}
              // initalFovEnable={locatingState === "relocating"}
              tileEnableOptions={{
                showFov: locatingState === "relocating",
                editFov: locatingState === "relocating",
              }}
            />
          </div>
          <div style={{ display: tabKey === "monitor" ? "" : "none" }}>
            <MonitorModule />
          </div>
        </div>
      </div>
    </div>
  )
}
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

  useEffect(() => {
    let count = 0
    match(scanStatus[currentScanId])
      .with("scanning", (x) => {
        time.current = setInterval(() => {
          if (count < 99) {
            setPercent((prev) => prev + 1)
            count++
          } else {
            time.current && clearInterval(time.current)
          }
        }, 100)
      })
      .with("failed", "succeed", () => {
        setPercent(100)
        time.current && clearInterval(time.current)
      })
      .otherwise(() => {
        setPercent(0)
        time.current && clearInterval(time.current)
      })
  }, [scanStatus, currentScanId])

  const tileAffine = useMemo(() => {
    if (!!image && !!scanItem) {
      return tileAffineByScanLength(image.meta, scanItem.scanLength)
    } else {
      return undefined
    }
  }, [scanItem, image])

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
                status="active"
                percent={percent}
                size={[492, 20]}
              />
              <div className={style.desc}>图像采集中，请稍后...</div>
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
