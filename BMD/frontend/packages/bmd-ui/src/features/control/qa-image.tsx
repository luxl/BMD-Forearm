import {
  AcquisitionStatusAtom,
  QaLastResultAtom,
  QaStatusAtom,
} from "@atoms/control/forearm-qa-atom"
import { ImageState } from "@features/image/base"
import { CornerInfoQa } from "@features/image/corner-info/cornor-info"
import {
  InfoPositon,
  Infos,
  InfosElement2,
  infosElement,
} from "@features/image/corner-info/info-position"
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
import { D, F, O, pipe } from "@mobily/ts-belt"
import { imageApiClient } from "@api/image-api"
import { unpack } from "msgpackr"
import { qaApiClient } from "@api/qa-api"

const initCornerInfoQa = (): Partial<CornerInfoQa> => {
  return {
    institutionName: "徐州市第一人民医院",
    equipment: "Dexa Pro-I",
    membraneSize: "体膜规格：40*60*80 (mm)",
    membraneName: "铝体膜",
    current: "mA=0.20/0.40",
    voltage: "kV=85/55",
    // acquisitionTime:''
  }
}
import { DateTime } from "luxon"
import { systemApiClient } from "@api/system-api"

interface TopLeft {
  membraneSize: string
  membraneName: string
  acqusitionTime: string
}
interface TopRight {
  institutionName: string
  equipment: string
}
interface BottomLeft {
  current: string
  voltage: string
}

interface BottomRight {
  widthLevel: string
  shape: string
}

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
  const [reconState, setReconState] = useState(true)
  const [gatherState, setGatherState] = useState<
    "default" | "success" | "failed"
  >("default")

  const qaLastResult = useAtomValue(QaLastResultAtom)
  const [is, setIs] = useState<{
    topLeft: TopLeft
    topRight: TopRight
    bottomLeft: BottomLeft
    bottomRight: BottomRight
  }>(() => ({
    topLeft: {
      membraneSize: "体膜规格：40*60*80 (mm)",
      membraneName: "铝体膜",
      acqusitionTime: "",
    },
    topRight: {
      institutionName: "徐州市第一人民医院",
      equipment: "Dexa Pro-I",
    },
    bottomLeft: { current: "mA=0.20/0.40", voltage: "kV=85/55" },
    bottomRight: { widthLevel: "", shape: "" },
  }))
  const infos = useMemo<{
    tl: Infos
    tr: Infos
    bl: Infos
    br: Infos
  }>(() => {
    const color = "#44A755"
    const tl = {
      info: [
        is.topLeft.membraneSize,
        is.topLeft.membraneName,
        is.topLeft.acqusitionTime
          ? DateTime.fromISO(is.topLeft.acqusitionTime).toFormat(
              "yyyy-LL-dd HH:mm:ss",
            )
          : "",
      ]
        .filter((x) => x !== "")
        .map((x) => ({ text: x, color })),
      position: InfoPositon.topLeft,
      display: true,
    }
    const tr = {
      info: [is.topRight.institutionName, is.topRight.equipment]
        .filter((x) => x !== "")
        .map((x) => ({ text: x, color })),
      position: InfoPositon.topRight,
      display: true,
    }
    const bl = {
      info: [is.bottomLeft.current, is.bottomLeft.voltage]
        .filter((x) => x !== "")
        .map((x) => ({ text: x, color })),
      position: InfoPositon.bottomLeft,
      display: true,
    }
    const br = {
      info: [is.bottomRight.widthLevel, is.bottomRight.shape]
        .filter((x) => x !== "")
        .map((x) => ({ text: x, color })),
      position: InfoPositon.bottomRight,
      display: true,
    }
    return { tl, tr, bl, br }
  }, [is])

  useEffect(() => {
    if (realTimeImage) {
      const i = doubleEnergyImageToImageState(realTimeImage)
      const m = i.low?.meta
      if (m) {
        const ww = m.minMax.max - m.minMax.min
        const wl = m.minMax.min + ww * 0.5
        setImage(i.low)
        setIs((s) => ({
          ...s,
          bottomRight: {
            ...s.bottomRight,
            widthLevel: `WW=${ww}/WL=${wl}`,
            shape: `${m.shape[0]}*${m.shape[2]}`,
          },
        }))
      }
    }
  }, [realTimeImage])

  useEffect(() => {
    const t = qaLastResult?.qa.startDate.toString()
    t
      ? setIs((s) => ({ ...s, topLeft: { ...s.topLeft, acqusitionTime: t } }))
      : null
    qaLastResult
      ? pipe(
          qaLastResult.scanId,
          O.match(async (scanId) => {
            await imageApiClient
              .getDoubleEnergyImageData({
                params: { scanId: scanId },
                responseType: "arraybuffer",
              })
              .then((img) => {
                try {
                  const t = doubleEnergyImageToImageState(unpack(img))
                  console.log("198", t)
                  const m = t.low?.meta
                  if (m) {
                    setImage(t.low)

                    const ww = m.minMax.max - m.minMax.min
                    const wl = m.minMax.min + ww * 0.5
                    setIs((s) => ({
                      ...s,
                      bottomRight: {
                        ...s.bottomRight,
                        widthLevel: `WW=${ww}/WL=${wl}`,
                        shape: `${m.shape[0]}*${m.shape[2]}`,
                      },
                    }))
                  }
                } catch (e) {
                  console.error("parse double energy failed", e)
                }
              })
              .catch((e) => console.error("get image failed", e))
          }, F.ignore),
        )
      : null
  }, [qaLastResult])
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
    // console.log(acquisitionStatus, reconState, gatherState)
    match([acquisitionStatus, reconState, gatherState])
      .with(["gather", true, "success"], () => {
        setAcquisitionStatus("finished")
      })
      .with(
        ["gather", true, "failed"],
        ["gather", false, "success"],
        ["gather", false, "failed"],
        ["finished", true, "failed"],
        ["finished", false, "success"],
        ["finished", false, "failed"],
        () => {
          setAcquisitionStatus("default")
          setQaId(uuidv4())
          setReconState(true)
          setGatherState("default")
        },
      )
      .otherwise(() => {})
  }, [acquisitionStatus, reconState, gatherState])

  useEffect(() => {
    const getSettingOther = async () => {
      return await systemApiClient.getSettingOther()
    }
    getSettingOther()
      .then((s) => {
        const institutionName = s.systemParameters.hospitalName
        if (institutionName) {
          setIs((is) => ({
            ...is,
            topRight: { ...is.topRight, institutionName },
          }))
        }
      })
      .catch((e) => console.error(e))
    const getSettingInfo = async () => {
      return await systemApiClient.getSettingInfo()
    }
    getSettingInfo()
      .then((s) => {
        const equipment = s.deviceName
        if (equipment) {
          setIs((is) => ({
            ...is,
            topRight: { ...is.topRight, equipment },
          }))
        }
      })
      .catch((e) => console.error(e))
  }, [])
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
        }, 190)
      })
      .with("finished", () => {
        setPercent(100)
        time.current && clearInterval(time.current)
        // setInfoState((s) => ({
        //   ...s,
        //   acquisitionTime: new Date().toDateString(),
        // }))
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
            tileEnableOptions={{ qa: true }}
          />
        </div>
      )}
      {controlStatus === "measure" ? <InfosElement2 infos={infos.tl} /> : ""}
      {controlStatus === "measure" ? <InfosElement2 infos={infos.tr} /> : ""}
      {controlStatus === "measure" ? <InfosElement2 infos={infos.bl} /> : ""}
      {controlStatus === "measure" ? <InfosElement2 infos={infos.br} /> : ""}
    </div>
  )
}
