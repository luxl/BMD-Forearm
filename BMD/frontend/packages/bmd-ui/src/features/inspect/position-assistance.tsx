import LeftForearmImg from "@assets/imgs/inspect/sketch-map/Forearm.jpg"
import RightForearmImg from "@assets/imgs/inspect/sketch-map/RightForearm.jpg"
import FullBodyImg from "@assets/imgs/inspect/sketch-map/FullBody.jpg"
import HandImg from "@assets/imgs/inspect/sketch-map/Hand.jpg"
import RightHandImg from "@assets/imgs/inspect/sketch-map/RightHand.jpg"
import LateralSpineImg from "@assets/imgs/inspect/sketch-map/LateralSpine.jpg"
import LeftFemurImg from "@assets/imgs/inspect/sketch-map/LeftFemur.jpg"
import OrthopedicHipImg from "@assets/imgs/inspect/sketch-map/OrthopedicHip.jpg"
import RightOrthopedicHipImg from "@assets/imgs/inspect/sketch-map/RightOrthopedicHip.jpg"
import OrthopedicKneeImg from "@assets/imgs/inspect/sketch-map/OrthopedicKnee.jpg"
import RightOrthopedicKneeImg from "@assets/imgs/inspect/sketch-map/RightOrthopedicKnee.jpg"
import OrthostaticSpineImg from "@assets/imgs/inspect/sketch-map/OrthostaticSpine.jpg"
import RightFemurImg from "@assets/imgs/inspect/sketch-map/RightFemur.png"
import SmallAnimalImg from "@assets/imgs/inspect/sketch-map/SmallAnimal.jpg"
import AtypicalFemurFractureImg from "@assets/imgs/inspect/sketch-map/AtypicalFemurFracture.png"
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
import { Empty } from "antd"
import csn from "classnames"
import { vec2 } from "gl-matrix"
import { useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
import { useRealtimeImage } from "src/signalr/realtime-image-hook"
import { P, match } from "ts-pattern"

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

  // const scanCounts = useMemo(
  //   () => new Array<number>(scanItems.length).fill(0),
  //   [scanItems.length],
  // )
  // const locatingState = useCallback(
  //   (id: string) =>
  //     match([scanStatus[id]])
  //       .with(["locating"], (): LocatingState => "locating")
  //       .with(["relocating"], (): LocatingState => "relocating")
  //       .otherwise((): LocatingState => "others"),
  //   [scanStatus],
  // )
  // const isShowPositionAssistance = useCallback(
  //   (id: string) =>
  //     match([scanStatus[id]])
  //       .with(["locating"], ["relocating"], (x) => {
  //         return true
  //       })
  //       .otherwise(() => false),
  //   [scanStatus],
  // )
  // return (
  //   <>
  //     {scanCounts.map((v, i) => {
  //       return (
  //         <div
  //           key={i}
  //           className={scanItems[i]!.scanId === selectedScanId ? "" : "hidden"}
  //         >
  //           {isShowPositionAssistance(scanItems[i]!.scanId) ? (
  //             <PositionAssistanceItem
  //               locatingState={locatingState(scanItems[i]!.scanId)}
  //               type={scanItems[i]!.type}
  //               scanItem={scanItems[i]!}
  //             />
  //           ) : (
  //             <CurrentImage
  //               type={scanItems[i]!.type}
  //               scanItem={scanItems[i]!}
  //             />
  //           )}
  //         </div>
  //       )
  //     })}
  //     {scanItems.length === 0 ? (
  //       <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
  //     ) : (
  //       <></>
  //     )}
  //   </>
  // )

  return (
    <>
      {scanItems.map((v, i) => {
        console.log(v.type)
        if (!scanItems) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
        const isShowPositionAssistance = match(scanStatus[v.scanId])
          .with("relocating", "waiting-scanning", "waiting-locating", (x) => {
            return true
          })
          .otherwise(() => false)

        const locatingState: LocatingState = match(scanStatus[v.scanId])
          .with(
            "waiting-locating",
            "waiting-scanning",
            (): LocatingState => "locating",
          )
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
  const [tabKey, setTabKey] = useState<"image" | "sketchMap">("sketchMap")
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
      .with(P.union("relocating", "others"), () => setTabKey("image"))
      .otherwise(() => setTabKey("sketchMap"))
  }, [locatingState])

  return (
    <div className={style.main}>
      <div className={style.theme}> 定位辅助</div>
      <div className={csn(style.tabs)}>
        <div className={csn(style.title, "flex a-center")}>
          <div
            className={csn(
              style.tab,
              tabKey === "sketchMap" ? style.active : "",
            )}
            onClick={() => setTabKey("sketchMap")}
          >
            示意图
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
                backwardsScan: backwardScans.includes(scanItem.type),
                inverseCamera: inverseCamera.includes(scanItem.type),
              }}
            />
          </div>
          <div style={{ display: tabKey === "sketchMap" ? "" : "none" }}>
            <SketchMap type={type} />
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
          <Viewer
            tileId={scanItem.scanId}
            image={image}
            tileAffine={tileAffine}
            refreshConcern={refreshConcern}
            tileEnableOptions={{}}
          />
        </div>
      </div>
    </div>
  )
}

const SketchMap: FC<{ type: string | null }> = ({ type }) => {
  return (
    <div className={style.sketchMap}>
      {match(type)
        .with("OrthostaticSpine", () => <img src={OrthostaticSpineImg} />)
        .with("WaterModel", () => <img src={OrthostaticSpineImg} />)
        .with("LeftFemur", () => <img src={LeftFemurImg} />)
        .with("RightFemur", () => <img src={RightFemurImg} />)
        .with("FullBody", () => <img src={FullBodyImg} />)
        .with("LateralSpine", () => <img src={LateralSpineImg} />)
        .with("SmallAnimal", () => <img src={SmallAnimalImg} />)
        .with("LeftForearm", () => <img src={LeftForearmImg} />)
        .with("RightForearm", () => <img src={RightForearmImg} />)
        .with("LeftHand", () => <img src={HandImg} />)
        .with("RightHand", () => <img src={RightHandImg} />)
        .with("LeftOrthopedicHip", () => <img src={OrthopedicHipImg} />)
        .with("RightOrthopedicHip", () => <img src={RightOrthopedicHipImg} />)
        .with("LeftOrthopedicKnee", () => <img src={OrthopedicKneeImg} />)
        .with("RightOrthopedicKnee", () => <img src={RightOrthopedicKneeImg} />)
        .with("AtypicalFemurFracture", () => (
          <img src={AtypicalFemurFractureImg} />
        ))
        .otherwise(() => (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ))}
    </div>
  )
}
