import { analysisApiClient } from "@api/analysis-api.ts"
import { imageApiClient } from "@api/image-api"
import { protocolApiClient } from "@api/protocol-api"
import {
  CurrentAnalysisScanIdAtom,
  CurrentAnalysisScanTypeAtom,
  IsClickFinishedAtom,
  MaskAtom,
  ResultAtom,
  RoiAtom,
  ScanAnalysisResultAtom,
  resetAnalysisAtom,
} from "@atoms/analysis/analysis-atom"
import { ImageData, ProtocolType } from "@atoms/study/protocol-scan-atom"
import { CurrentAnalysis } from "@features/analysis/current-analysis"
import { CurrentImage } from "@features/analysis/current-image"
import { Params } from "@features/analysis/params"
import { RoiTools } from "@features/analysis/roi-tools"
import { ImageState } from "@features/image/base.ts"
import { doubleEnergyImageToImageState } from "@features/image/utils"
import { ScanStepItem, StepLine } from "@features/inspect/scan-queue"
import { StudyInformation } from "@features/inspect/study-information"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  AnalysisState,
  AnalysisStateSchema,
} from "@schema/analysis/analysis-state-schema.ts"
import { ProtocolItem } from "@schema/protocol/protocol-schema"
import { ScanItem } from "@schema/protocol/scan-schema"
import style from "@styles/pages/analysis/create-analysis.module.scss"
import { Spin, message, Button } from "antd"
import csn from "classnames"
import { useAtom, useSetAtom } from "jotai"
import { unpack } from "msgpackr"
import { FC, useEffect, useMemo, useState } from "react"
import { EMPTY, from, of, switchMap } from "rxjs"
import { match } from "ts-pattern"
import * as uuid from "uuid"
import { useServerEventsR } from "../../signalr/server-events-hook.ts"
import { LeftFemurRoi } from "@schema/analysis/analysis-roi-schema.ts"

const CurrentView: FC<{ scanId: string; image: ImageState | undefined }> = ({
  scanId,
  image,
}) => {
  // const image = useMemo(() => images[scanId], [images, scanId])
  const tileAffine = useMemo(() => {
    if (!!image) {
      return image.meta.affine
    } else {
      return undefined
    }
  }, [image])
  useEffect(() => {
    // console.log(image)
  }, [image])

  return (
    <CurrentImage
      scanId={scanId}
      image={image}
      tileAffine={tileAffine}
      tileEnableOptions={{ roi: true, modify: true }}
    />
  )
}
export const Analysis: FC<{
  patientId: string
  studyId: string
  protocolId: string
}> = ({ patientId, studyId, protocolId }) => {
  const analysisState$ = useServerEventsR("analysis-state", AnalysisStateSchema)
  const [protocolDetail, setProtocolDetail] = useState<ProtocolItem>()
  const [currentScanId, setCurrentScanId] = useAtom(CurrentAnalysisScanIdAtom)
  const [currentScanType, setCurrentScanType] = useAtom(
    CurrentAnalysisScanTypeAtom,
  )
  const [scanAnalysisResult, setScanAnalysisResult] = useAtom(
    ScanAnalysisResultAtom,
  )
  const [images, setImages] = useState<ImageData>(D.makeEmpty())
  const reset = useSetAtom(resetAnalysisAtom)
  const [roi, setRoi] = useAtom(RoiAtom)
  const [mask, setMask] = useAtom(MaskAtom)
  const [result, setResult] = useAtom(ResultAtom)
  const [isClickFinished, setClickFinished] = useAtom(IsClickFinishedAtom)

  useEffect(() => {
    const getProtocolDetail = async () => {
      return await protocolApiClient.getProtocolDetail({
        params: { id: protocolId },
      })
    }
    getProtocolDetail()
      .then((data) => {
        const currentScanId = pipe(
          data,
          O.fromNullable,
          O.flatMap((s) => s.scans),
          O.flatMap(A.head),
          O.map((s) => s.scan.id),
          O.getWithDefault(""),
          F.toMutable,
        )
        const currentScanType = pipe(
          data,
          O.fromNullable,
          O.flatMap((s) => s.scans),
          O.flatMap(A.head),
          O.map((s) => s.scan.scanType || ""),
          O.getWithDefault(""),
          F.toMutable,
        )
        setProtocolDetail(data)
        setCurrentScanId(currentScanId)
        setCurrentScanType(currentScanType as ProtocolType)
      })
      .catch((err) => console.log(err.message))
  }, [])

  useEffect(() => {
    const sub = analysisState$.subscribe({
      next(v) {
        // 已有分析
        if (!currentScanId) return
        setScanAnalysisResult((prev) => pipe(prev, D.set(currentScanId, v)))
        setAnalysisState(v as AnalysisState)
        match([isClickFinished, v.Kind])
          .with([true, "roi-ays-ok"], () => {
            submitParam()
          })
          .otherwise(() => {})
      },
    })
    return () => sub.unsubscribe()
  }, [analysisState$, isClickFinished, currentScanId])

  // todo 待删除
  console.log("result", scanAnalysisResult[currentScanId])

  useEffect(() => {
    if (!currentScanId) return
    const getStatus = async () => {
      return await analysisApiClient.getStatus({
        params: { scanId: currentScanId },
      })
    }
    const analysisFull = async (analysisId: string) => {
      return await analysisApiClient.analysisFull(undefined, {
        params: {
          patientId,
          studyId,
          analysisId,
          scanId: currentScanId,
          scanType: currentScanType,
        },
      })
    }
    const x = from(getStatus()).pipe(
      switchMap((s) => {
        if (s) {
          return of(s)
        } else {
          let analysisId = uuid.v4()
          return from(analysisFull(analysisId)).pipe(switchMap((_) => EMPTY))
        }
      }),
    )
    const r = x.subscribe({
      next: (v) => {
        setScanAnalysisResult((prev) => pipe(prev, D.set(currentScanId, v)))
        setAnalysisState(v)
      },
    })
    return () => {
      r.unsubscribe()
    }
  }, [currentScanId])

  useEffect(() => {
    match(isClickFinished)
      .with(true, () => {
        message.loading({
          key: "renal-analyzing",
          content: "参数计算中",
          duration: 0,
        })
        match([currentScanType])
          .with(["RightFemur"], ["LeftFemur"], ["BiFemur"], () => {
            submitRoi()
          })
          .otherwise(() => {
            submitParam()
          })
      })
      .otherwise(() => {})
  }, [isClickFinished])

  useEffect(() => {
    return () => {
      reset()
    }
  }, [])

  // query image
  useEffect(() => {
    if (images[currentScanId]) {
      return
    }
    pipe(
      currentScanId,
      O.match(async (scanId) => {
        await imageApiClient
          .getDoubleEnergyImageData({
            params: { scanId: scanId },
            responseType: "arraybuffer",
          })
          .then((img) => {
            try {
              const t = doubleEnergyImageToImageState(unpack(img))
              setImages((prev) => pipe(prev, D.set(scanId, t)))
            } catch (e) {
              console.error("parse double energy failed", e)
            }
          })
          .catch((e) => console.error("get image failed", e))
      }, F.ignore),
    )
  }, [currentScanId, images])

  const setAnalysisState = (item: AnalysisState) => {
    match(item)
      .with({ Kind: "full-ays-ok" }, (vv) => {
        setRoi((prev) => pipe(prev, D.set(currentScanId, vv.ImageRoi)))
        setMask((prev) => pipe(prev, D.set(currentScanId, vv.ImageMask)))
        setResult((prev) => pipe(prev, D.set(currentScanId, vv.AnalysisResult)))
      })
      .with({ Kind: "full-ays-busy" }, (vv) => {
        if (vv.ImageRoi) {
          setRoi((prev) => pipe(prev, D.set(currentScanId, vv.ImageRoi)))
        }
      })
      .with({ Kind: "roi-ays-ok" }, (vv) => {
        setRoi((prev) => pipe(prev, D.set(currentScanId, vv.ImageRoi)))
        setMask((prev) => pipe(prev, D.set(currentScanId, vv.ImageMask)))
      })
      .with({ Kind: "params-ays-ok" }, (vv) => {
        setResult((prev) => pipe(prev, D.set(currentScanId, vv.AnalysisResult)))
      })
      .with({ Kind: "full-ays-fail" }, (vv) => {
        message.error("分析失败")
        console.log(vv.ErrMsg)
      })
      .otherwise(() => {})
  }

  const submitRoi = () => {
    const setRoi = async () => {
      return await analysisApiClient.calcImageRoiAndMask(
        {
          ImageRoi: pipe(roi, D.get(currentScanId), O.toNullable),
        },
        {
          params: {
            patientId: patientId,
            studyId: studyId,
            analysisId: scanAnalysisResult[currentScanId]?.AnalysisId as string,
            scanId: currentScanId,
            scanType: currentScanType,
          },
        },
      )
    }
    setRoi().catch((err) => console.log(err.message))
  }

  const submitParam = () => {
    const setParam = async () => {
      return await analysisApiClient.calcBmdParams(
        {
          ImageRoi: pipe(roi, D.get(currentScanId), O.toNullable),
          ImageMask: pipe(mask, D.get(currentScanId), O.toNullable),
        },
        {
          params: {
            patientId,
            studyId,
            analysisId: scanAnalysisResult[currentScanId]?.AnalysisId as string,
            scanId: scanAnalysisResult[currentScanId]?.ScanId as string,
            scanType: currentScanType,
          },
        },
      )
    }
    setParam()
      .then(() => {
        message.destroy("renal-analyzing")
        message.success("提交分析成功")
        setClickFinished(false)
      })
      .catch((err) => {
        message.destroy("renal-analyzing")
        message.error("提交分析失败")
        setClickFinished(false)
        console.log(err)
      })
  }

  const stepList = useMemo(() => {
    return pipe(
      protocolDetail,
      O.fromNullable,
      O.flatMap((s) =>
        s.scans.map((v) => ({
          id: v.scan.id,
          type: v.scan.scanType,
          title: v.scan?.name + "",
          status: "created" as "success" | "pending" | "created",
          isLine: false,
          isCurrent: v.scan.id === currentScanId,
        })),
      ),
      O.getWithDefault([] as any),
      A.deepFlat,
      F.toMutable,
    )
  }, [protocolDetail, currentScanId])

  const scan = useMemo(() => {
    return pipe(
      protocolDetail,
      O.fromNullable,
      O.flatMap((p) =>
        pipe(
          p.scans,
          A.find((s) => s.scan.id === currentScanId),
          O.map((s) => s.scan),
        ),
      ),
      F.toMutable,
    )
  }, [protocolDetail, currentScanId])

  return (
    <Spin size="large" tip="加载中..." spinning={!protocolDetail}>
      <div className={csn(style.main, "flex")}>
        <div className={csn(style.left, "flex column")}>
          <StudyInformation studyId={studyId} closeSpin={() => {}} />
          <div className={style.imageList}>
            <div className={style.theme}>影像列表</div>
            <div className={style.step}>
              <StepLine
                stepList={stepList as ScanStepItem[]}
                isShowStatus={false}
                onSelect={(id) => setCurrentScanId(id)}
                onSelectType={(type) =>
                  setCurrentScanType(type as ProtocolType)
                }
              />
            </div>
          </div>
          <div className={style.params}>
            <Params scan={scan as ScanItem} />
            <Button onClick={() => submitParam()}>测试param分析</Button>
          </div>
        </div>
        <div className={style.content}>
          <div className={csn(style.top, "flex a-center")}>
            <div className={style.auxiliary}>
              {protocolDetail?.scans.map((s) => {
                return (
                  <div
                    key={s.scan.id}
                    className={
                      s.scan.id === currentScanId
                        ? csn(style.auxiliaryBox)
                        : "hidden"
                    }
                  >
                    <CurrentView
                      scanId={s.scan.id}
                      image={images[s.scan.id]}
                    ></CurrentView>
                  </div>
                )
              })}

              {/* <CurrentImage
                scanId={currentScanId}
                image={image}
                tileAffine={tileAffine}
                tileEnableOptions={{ roi: true, modify: true }}
              /> */}
            </div>
            <div className={style.followUp}>
              <CurrentAnalysis studyId={studyId} protocolId={protocolId} />
            </div>
          </div>
          <div className={style.control}>
            <RoiTools studyId={studyId} />
          </div>
        </div>
      </div>
    </Spin>
  )
}
