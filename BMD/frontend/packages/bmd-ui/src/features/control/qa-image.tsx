import { imageApiClient } from "@api/image-api"
import { systemApiClient } from "@api/system-api"
import {
  AcquisitionStatusAtom,
  QaLastResultAtom,
  QaStatusAtom,
} from "@atoms/control/forearm-qa-atom"
import { ImageState } from "@features/image/base"
import { CornerInfoQa } from "@features/image/corner-info/cornorInfo"
import {
  InfoLocation,
  Infos,
  InfosComponent,
} from "@features/image/corner-info/infoLocation"

import { doubleEnergyImageToImageState } from "@features/image/utils"
import { Viewer } from "@features/image/viewer"
import { F, O, pipe } from "@mobily/ts-belt"
import { DoubleEnergyImage } from "@schema/protocol/scan-schema"
import style from "@styles/features/control/image.module.scss"
import { Progress } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { unpack } from "msgpackr"
import { FC, useEffect, useMemo, useRef, useState } from "react"
import { useRealtimeImage } from "src/signalr/realtime-image-hook"
import { P, match } from "ts-pattern"

const initCornerInfoQa = (): Partial<CornerInfoQa> => {
  return {
    // institutionName: "徐州市第一人民医院",
    // equipment: "Dexa Pro-I",
    membraneSize: "体膜规格：40*60*80 (mm)",
    membraneName: "铝体膜",
    current: "mA=0.20/0.40",
    voltage: "kV=85/55",
    // acquisitionTime:''
  }
}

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

export const Image: FC<{
  gatherState: "default" | "failed" | "success"
  reconState: "default" | "failed" | "success"
  measureState: "default" | "failed" | "success"
}> = ({ reconState, measureState, gatherState }) => {
  const [percent, setPercent] = useState(0)
  const [acquisitionStatus, setAcquisitionStatus] = useAtom(
    AcquisitionStatusAtom,
  )
  const time = useRef<NodeJS.Timeout | null>(null)

  const [controlStatus, setControlStatus] = useAtom(QaStatusAtom)
  const realTimeImage: DoubleEnergyImage | undefined = useRealtimeImage()
  const [image, setImage] = useState<ImageState | undefined>(undefined)

  const qaLastResult = useAtomValue(QaLastResultAtom)
  const [is, setIs] = useState<{
    topLeft: TopLeft
    topRight: TopRight
    bottomLeft: BottomLeft
    bottomRight: BottomRight
  }>(() => ({
    topLeft: {
      membraneSize: "体膜规格：40*60*80 (mm)",
      membraneName: "INNO铝体膜",
      acqusitionTime: "",
    },
    topRight: {
      institutionName: "", //"徐州市第一人民医院",
      equipment: "", // "Dexa Pro-I",
    },
    bottomLeft: { current: "mA=0.35/0.45", voltage: "kV=85/55" },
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
      position: InfoLocation.topLeft,
      display: true,
    }
    const tr = {
      info: [is.topRight.institutionName, is.topRight.equipment]
        .filter((x) => x !== "")
        .map((x) => ({ text: x, color })),
      position: InfoLocation.topRight,
      display: true,
    }
    const bl = {
      info: [is.bottomLeft.current, is.bottomLeft.voltage]
        .filter((x) => x !== "")
        .map((x) => ({ text: x, color })),
      position: InfoLocation.bottomLeft,
      display: true,
    }
    const br = {
      info: [is.bottomRight.widthLevel, is.bottomRight.shape]
        .filter((x) => x !== "")
        .map((x) => ({ text: x, color })),
      position: InfoLocation.bottomRight,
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
    const t = qaLastResult?.qa?.startDate
      ? qaLastResult?.qa.startDate.toString()
      : null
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
                  // console.log("198", t)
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
    console.log(acquisitionStatus, gatherState, reconState, measureState)
    match([acquisitionStatus, reconState, measureState, gatherState])
      .with(["gather", P._, P._, P._], (x) => {
        time.current = setInterval(() => {
          if (percent < 99) {
            setPercent((prev) => prev + 1)
          } else {
            time.current && clearInterval(time.current)
          }
        }, 190)
      })
      .with(["finished", "success", "success", "success"], () => {
        setPercent(100)
        time.current && clearInterval(time.current)
      })
      .with(
        [P._, "failed", P._, P._],
        [P._, P._, "failed", P._],
        [P._, P._, P._, "failed"],
        () => {
          setPercent(0)
          time.current && clearInterval(time.current)
        },
      )
      .otherwise(() => {
        setPercent(0)
        time.current && clearInterval(time.current)
      })
    return () => {
      time.current && clearInterval(time.current)
    }
  }, [acquisitionStatus, reconState, measureState, gatherState, percent])

  useEffect(() => {
    return () => {
      setPercent(0)
      time.current && clearInterval(time.current)
    }
  }, [])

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
      {/* {controlStatus === "measure" ? <InfosComponent infos={infos.tl} /> : ""}
      {controlStatus === "measure" ? <InfosComponent infos={infos.tr} /> : ""}
      {controlStatus === "measure" ? <InfosComponent infos={infos.bl} /> : ""}
      {controlStatus === "measure" ? <InfosComponent infos={infos.br} /> : ""} */}
    </div>
  )
}
