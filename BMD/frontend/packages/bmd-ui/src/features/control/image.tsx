import {
  AcquisitionStatusAtom,
  QaStatusAtom,
} from "@atoms/control/forearm-qa-atom"
import { ImageState } from "@features/image/base"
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
import { FC, useEffect, useRef, useState } from "react"
import { distinctUntilChanged } from "rxjs"
import { useRealtimeImage } from "src/signalr/realtime-image-hook"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { match } from "ts-pattern"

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

  useEffect(() => {
    console.log("35", realTimeImage)
    if (realTimeImage) {
      const i = doubleEnergyImageToImageState(realTimeImage)
      console.log("38", i)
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
              message.error("采集失败，请重新采集")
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
        <div>
          <Viewer
            tileId={"qa"}
            image={image}
            tileAffine={image?.meta.affine}
            refreshConcern={0}
            tileEnableOptions={{}}
          />
        </div>
      )}
    </div>
  )
}
