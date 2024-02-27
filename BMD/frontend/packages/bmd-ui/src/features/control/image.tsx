import {
  AcquisitionStatusAtom,
  QaStatusAtom,
} from "@atoms/control/forearm-qa-atom"
import { ImageState } from "@features/image/base"
import {
  CornerInfo,
  CornerInfoCT,
  CornerInfoQa,
  initCornerInfoCT,
} from "@features/image/corner-info/cornor-info"
import { infosElement } from "@features/image/corner-info/info-position"
import { getInfoCollection } from "@features/image/corner-info/utils"
import { doubleEnergyImageToImageState } from "@features/image/utils"
import { Viewer } from "@features/image/viewer"
import {
  DoubleEnergyImage,
  ServerScanStateSchema,
} from "@schema/protocol/scan-schema"
import style from "@styles/features/control/image.module.scss"
import { Progress, message } from "antd"
import csn from "classnames"
import { deepEqual } from "fast-equals"
import { useAtom } from "jotai"
import { FC, useEffect, useMemo, useRef, useState } from "react"
import { distinctUntilChanged } from "rxjs"
import { useRealtimeImage } from "src/signalr/realtime-image-hook"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { match } from "ts-pattern"

const initCornerInfoQa = (): Partial<CornerInfoQa> => {
  return {
    institutionName: "徐州市第一人民医院",
    equipment: "Dexa Pro-I",
    membraneSize: "体膜规格：40*60*80 (mm)",
    membraneName: "铝体膜",
    // acquisitionTime:''
  }
}

export const Image: FC<{}> = () => {
  const [percent, setPercent] = useState(0)
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const time = useRef<NodeJS.Timeout | null>(null)
  const [imageId, setImageId] = useState("")
  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const serverStateEvent$ = useServerEventsR(
    "server-scan-state",
    ServerScanStateSchema,
  )
  const realTimeImage: DoubleEnergyImage | undefined = useRealtimeImage()
  const [image, setImage] = useState<ImageState | undefined>(undefined)
  const [infoState, setInfoState] =
    useState<Partial<CornerInfo>>(initCornerInfoQa())

  const infoCollection = useMemo(
    () => getInfoCollection(infoState),
    [infoState],
  )

  useEffect(() => {
    console.log("666", infoCollection)
  }, [infoCollection])
  useEffect(() => {
    if (realTimeImage) {
      const i = doubleEnergyImageToImageState(realTimeImage)
      setImage(i.bmd)
    }
  }, [realTimeImage])

  useEffect(() => {
    const s = serverStateEvent$
      .pipe(distinctUntilChanged((prev, curr) => deepEqual(prev, curr)))
      .subscribe({
        next(v) {
          match(v.State)
            .with("succeed", () => {
              setAcquisitionStatus("finished")
              setImageId(v.ScanId)
            })
            .with("failed", () => {
              message.error("采集失败，请重新采集", 4)
              setAcquisitionStatus("recapture")
            })
            .otherwise(() => {})
        },
      })
    return () => s.unsubscribe()
  }, [serverStateEvent$])

  useEffect(() => {
    let count = 0
    match(acquisitionStatus)
      .with("gather", (x) => {
        time.current = setInterval(() => {
          if (count < 99) {
            setPercent((prev) => prev + 1)
            count++
          } else {
            time.current && clearInterval(time.current)
          }
        }, 150)
      })
      .with("finished", () => {
        setPercent(100)
        time.current && clearInterval(time.current)
        setInfoState((s) => ({
          ...s,
          acquisitionTime: new Date().toLocaleString(),
        }))
      })
      .otherwise(() => {
        setPercent(0)
        time.current && clearInterval(time.current)
      })
  }, [acquisitionStatus])

  return (
    <div className={style.main}>
      {controlStatus === "acquisition" ? (
        <>
          <div
            className={csn(
              style.processBox,
              acquisitionStatus === "gather" || acquisitionStatus === "finished"
                ? ""
                : "hidden",
            )}
          >
            <Progress
              className={csn(style.process)}
              status="active"
              percent={percent}
              size={[492, 20]}
            />
            <div className={style.desc}>
              {acquisitionStatus === "gather"
                ? "  图像采集中，请稍后..."
                : acquisitionStatus === "finished"
                  ? "采集完成"
                  : ""}
            </div>
          </div>
          <div
            className={csn(
              style.errMsg,
              acquisitionStatus === "recapture" ? "" : "hidden",
            )}
          >
            本次采集未完成
          </div>
        </>
      ) : (
        <div style={{ width: "100%", height: "100%" }}>
          <Viewer
            tileId={"qa"}
            image={image}
            tileAffine={image?.meta.affine}
            refreshConcern={0}
            tileEnableOptions={{}}
          />
          {666}
          {infosElement(infoCollection.topLeft)}
          {infosElement(infoCollection.topRight)}
        </div>
      )}
    </div>
  )
}
