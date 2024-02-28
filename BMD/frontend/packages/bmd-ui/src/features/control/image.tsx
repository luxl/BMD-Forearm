import {
  AcquisitionStatusAtom,
  QaLastResultAtom,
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
import { useAtom, useAtomValue } from "jotai"
import { FC, useEffect, useMemo, useRef, useState } from "react"
import { distinctUntilChanged } from "rxjs"
import { useRealtimeImage } from "src/signalr/realtime-image-hook"
import { useServerEventsR } from "src/signalr/server-events-hook"
import { match } from "ts-pattern"
import { z } from "zod"
import { v4 as uuidv4 } from "uuid"
import { D } from "@mobily/ts-belt"
import { qaApiClient } from "@api/qa-api"

const initCornerInfoQa = (): Partial<CornerInfoQa> => {
  return {
    institutionName: "徐州市第一人民医院",
    equipment: "Dexa Pro-I",
    membraneSize: "体膜规格：40*60*80 (mm)",
    membraneName: "铝体膜",
    // acquisitionTime:''
  }
}
import { DateTime } from "luxon"

const ReconStateSchema = z.object({
  Kind: z.enum(["ERROR"]),
})

export const Image: FC<{ setQaId: (id: string) => void }> = ({ setQaId }) => {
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
  const reconState$ = useServerEventsR("recon.state", ReconStateSchema)
  const realTimeImage: DoubleEnergyImage | undefined = useRealtimeImage()
  const [image, setImage] = useState<ImageState | undefined>(undefined)
  const [infoState, setInfoState] =
    useState<Partial<CornerInfo>>(initCornerInfoQa())
  const [reconState, setReconState] = useState(false)
  const [gatherState, setGatherState] = useState<
    "default" | "success" | "failed"
  >("default")
  const infoCollection = useMemo(
    () => getInfoCollection(infoState),
    [infoState],
  )
  const QaLastResult = useAtomValue(QaLastResultAtom)

  useEffect(() => {
    if (realTimeImage) {
      const i = doubleEnergyImageToImageState(realTimeImage)
      console.log("75", realTimeImage, i)
      setImage(i.bmd)
    }
  }, [realTimeImage])

  useEffect(() => {
    const s = QaLastResult?.qa.startDate.toISOTime()
    s
      ? setInfoState(
          D.set<Partial<CornerInfoQa>, "exposureTime", string>(
            "exposureTime",
            s,
          ),
        )
      : null
    // QaLastResult?.imageId
    // QaLastResult.
  }, [QaLastResult])
  useEffect(() => {
    const s = serverStateEvent$
      .pipe(distinctUntilChanged((prev, curr) => deepEqual(prev, curr)))
      .subscribe({
        next(v) {
          match(v.State)
            .with("succeed", () => {
              setImageId(v.ScanId)
              setGatherState("success")
              // console.log("22222222222", DateTime.now())
            })
            .with("failed", () => {
              message.error("采集失败，请重新采集", 4)
              setGatherState("failed")
            })
            .otherwise(() => {})
        },
      })
    return () => s.unsubscribe()
  }, [serverStateEvent$])

  useEffect(() => {
    const s = reconState$.subscribe({
      next(v) {
        match(v)
          .with({ Kind: "ERROR" }, () => {
            message.error("重建失败")
            setReconState(false)
          })
          .otherwise(() => {
            setReconState(true)
          })
      },
    })
    return () => {
      s.unsubscribe()
    }
  }, [reconState$, setReconState])

  useEffect(() => {
    match([acquisitionStatus, reconState, gatherState])
      .with(["gather", true, "success"], () => {
        setAcquisitionStatus("finished")
      })
      .with(
        ["gather", true, "failed"],
        ["gather", false, "success"],
        ["gather", false, "failed"],
        () => {
          setAcquisitionStatus("default")
          setQaId(uuidv4())
        },
      )
      .otherwise(() => {})
  }, [acquisitionStatus, reconState, gatherState])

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

  useEffect(() => {
    console.log("183", controlStatus)
  }, [controlStatus])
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
          {infosElement(infoCollection.topLeft)}
          {infosElement(infoCollection.topRight)}
        </div>
      )}
    </div>
  )
}
