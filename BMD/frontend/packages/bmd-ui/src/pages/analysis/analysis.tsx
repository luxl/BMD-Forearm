import { analysisApiClient } from "@api/analysis-api.ts"
import { imageApiClient } from "@api/image-api"
import { protocolApiClient } from "@api/protocol-api"
import { systemApiClient } from "@api/system-api.ts"
import {
  AnalysisResultAtom,
  CurrentAnalysisScanIdAtom,
  CurrentAnalysisScanTypeAtom,
  CurrentAysStateAtom,
  CurrentMaskAtom,
  CurrentMouseEmpowermentAtom,
  CurrentProtocolDetailAtom,
  CurrentRoiAtom,
  IgnoredSpinesAtom,
  MaskAtom,
  RoiAtom,
  ScanAnalysisResultAtom,
  SettingFunctionAtom,
  ValueState,
  resetAnalysisAtom,
} from "@atoms/analysis/analysis-atom"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom.ts"
import { ImageData, ProtocolType } from "@atoms/study/protocol-scan-atom"
import { OperatorAtom } from "@atoms/user-atom.ts"
import { SampleCamera } from "@chongming/imagew/dist/camera"
import { CurrentAnalysis } from "@features/analysis/current-analysis"
import { CurrentImage } from "@features/analysis/current-image"
import { Params } from "@features/analysis/params"
import { RoiTools } from "@features/analysis/roi-tools"
import { ImageState } from "@features/image/base.ts"
import { MouseEmpowerment } from "@features/image/empowerment/empowerment.ts"
import { doubleEnergyImageToImageState } from "@features/image/utils"
import { ScanStepItem, StepLine } from "@features/inspect/scan-queue"
import { StudyInformation } from "@features/inspect/study-information"
import { A, AO, D, F, O, pipe } from "@mobily/ts-belt"
import { ImageMask, ImageRoi } from "@schema/analysis/analysis-roi-schema.ts"
import {
  AnalysisState,
  AnalysisStateSchema,
} from "@schema/analysis/analysis-state-schema.ts"
import { ScanItem } from "@schema/protocol/scan-schema"
import style from "@styles/pages/analysis/create-analysis.module.scss"
import { useHistoryTravel } from "ahooks"
import { Spin, message } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { unpack } from "msgpackr"
import { FC, useEffect, useMemo, useRef, useState } from "react"
import {
  EMPTY,
  concat,
  concatAll,
  distinctUntilChanged,
  from,
  groupBy,
  map,
  mergeMap,
  of,
  switchMap,
  tap,
} from "rxjs"
import { match } from "ts-pattern"
import * as uuid from "uuid"
import { useServerEventsR } from "../../signalr/server-events-hook.ts"
import { deepEqual } from "fast-equals"
import { pluckFirst, useObservable } from "observable-hooks"

export interface StateHistory {
  tileId?: string
  camera?: SampleCamera
  mask?: Int16Array
  mouseEmpowerment?: MouseEmpowerment
  roiTools?: ImageRoi
  version?: number
}
export interface HistoryTravel<T> {
  value: T | undefined
  backLength: number
  forwardLength: number
  setValue: (val: T) => void
  go: (step: number) => void
  back: () => void
  forward: () => void
  reset: (...params: any[]) => void
}
const CurrentView: FC<{
  scanId: string
  image: ImageState | undefined
  compositionImage: ImageState | undefined
  isFullBody: boolean
  showMask: boolean
  viewStateHistory?: HistoryTravel<StateHistory>
  boneStateHistory?: HistoryTravel<StateHistory>
  interestStateHistory?: HistoryTravel<StateHistory>
}> = ({
  scanId,
  image,
  isFullBody,
  compositionImage,
  showMask,
  viewStateHistory,
  boneStateHistory,
  interestStateHistory,
}) => {
  // const image = useMemo(() => images[scanId], [images, scanId])
  const tileAffine = useMemo(() => {
    if (!!image) {
      return image.meta.affine
    } else {
      return undefined
    }
  }, [image])

  return (
    <CurrentImage
      scanId={scanId}
      image={image}
      tileAffine={tileAffine}
      tileEnableOptions={{
        showMask: true,
        cameraModify: true,
        showRoi: true,
        editMask: true,
        editRoi: true,
      }}
      compositionImage={compositionImage}
      isFullBody={isFullBody}
      showMask={showMask}
      viewStateHistory={viewStateHistory}
      boneStateHistory={boneStateHistory}
      interestStateHistory={interestStateHistory}
    />
  )
}

const ListenAysState: FC<{
  patientId: string
  studyId: string
  protocolId: string
  allScanIdTypeList: { id: string; type: string }[]
  setShowMask: (value: boolean) => void
}> = ({ patientId, studyId, protocolId, allScanIdTypeList, setShowMask }) => {
  const analysisState$ = useServerEventsR("analysis-state", AnalysisStateSchema)
  const [currentScanId, setCurrentScanId] = useAtom(CurrentAnalysisScanIdAtom)
  const [currentScanType, setCurrentScanType] = useAtom<ProtocolType | "">(
    CurrentAnalysisScanTypeAtom,
  )

  const currentScanParam$ = useObservable(
    (input$) => input$.pipe(map((i) => ({ id: i[0], type: i[1] }))),
    [currentScanId, currentScanType],
  )
  const [Roi, setRoi] = useAtom(RoiAtom)
  const [Mask, setMask] = useAtom(MaskAtom)
  const [Result, setResult] = useAtom(AnalysisResultAtom)
  const currentRoi = useAtomValue(CurrentRoiAtom)
  const currentMask = useAtomValue(CurrentMaskAtom)
  const currentAysState = useAtomValue(CurrentAysStateAtom)
  const [scanAnalysisResult, setScanAnalysisResult] = useAtom(
    ScanAnalysisResultAtom,
  )
  const selectedPatientIds = useAtomValue(SelectedPatientStudyAtom)

  // init scan analysis state
  const initAnalysis = (id: string, type: string) => {
    if (!id) return "分析失败"
    const getStatus = async () => {
      console.log("analysis status: ", id)
      return await analysisApiClient.getStatus({
        responseType: "arraybuffer",
        params: { scanId: id },
      })
    }
    const analysisFull = (analysisId: string) => {
      return AO.make(
        analysisApiClient.analysisFull(
          {
            ImageRoi: pipe(
              currentRoi,
              O.map((s) => s.ImageRoi),
              O.toNullable,
            ),
            ImageMask: pipe(
              currentMask,
              O.map((s) => s.ImageMask),
              O.toNullable,
            ),
          },
          {
            params: {
              patientId,
              studyId,
              analysisId,
              scanId: id,
              scanType: type,
            },
          },
        ),
      )
    }
    const x = from(getStatus()).pipe(
      switchMap((s) => {
        if (s) {
          return of(s)
        } else {
          let analysisId = uuid.v4()
          return from(analysisFull(analysisId)).pipe(
            switchMap((v) => {
              if (O.isNone(v)) {
                message.error("该扫描无法分析", 1.2)
              }
              return EMPTY
            }),
          )
        }
      }),
      distinctUntilChanged(deepEqual),
    )
    x.subscribe({
      next: (v) => {
        setScanAnalysisResult((prev) => pipe(prev, D.set(v.ScanId, v)))
        updateResultByAysState(v.ScanId, v)
      },
    })
    return "分析成功"
  }

  useEffect(() => {
    if (allScanIdTypeList.length === 0) return
    if (selectedPatientIds?.isAnalysed === false) return
    const x = pipe(
      allScanIdTypeList,
      A.map((s) => s.id && s.type && from(initAnalysis(s.id, s.type))),
      (s) => concat(s).pipe(concatAll()),
    )
    x.subscribe({
      next: (v) => {},
      error: (e) => {},
    })
  }, [allScanIdTypeList])
  useEffect(() => {
    const getStatus = async (id: string) => {
      return await analysisApiClient.getStatus({
        responseType: "arraybuffer",
        params: { scanId: id },
      })
    }
    const analysisFull = (
      analysisId: string,
      scanId: string,
      scanType: ProtocolType | "",
    ) => {
      return AO.make(
        analysisApiClient.analysisFull(
          {
            ImageRoi: pipe(
              currentRoi,
              O.map((s) => s.ImageRoi),
              O.toNullable,
            ),
            ImageMask: pipe(
              currentMask,
              O.map((s) => s.ImageMask),
              O.toNullable,
            ),
          },
          {
            params: {
              patientId,
              studyId,
              analysisId,
              scanId,
              scanType,
            },
          },
        ),
      )
    }

    const x = currentScanParam$.pipe(
      switchMap((param) =>
        !param
          ? EMPTY
          : from(getStatus(param.id)).pipe(
              switchMap((s) => {
                if (s) {
                  return of({ status: s, scanId: param.id })
                } else {
                  let analysisId = uuid.v4()
                  // console.log("analysisId: ", analysisId)
                  return from(
                    analysisFull(analysisId, param.id, param.type),
                  ).pipe(
                    switchMap((v) => {
                      if (O.isNone(v)) {
                        message.error("该扫描无法分析", 1.2)
                      }
                      return EMPTY
                    }),
                  )
                }
              }),
            ),
      ),
      groupBy((i) => i.scanId),
      mergeMap((i$) => i$.pipe(distinctUntilChanged(deepEqual))),
    )

    const r = x.subscribe({
      next: ({ status, scanId }) => {
        console.log("status", status, scanId)
        setScanAnalysisResult((prev) =>
          pipe(prev, D.set(status.ScanId, status)),
        )
        updateResultByAysState(status.ScanId, status)
      },
      error: (e) => {
        console.error(e)
      },
    })
    return () => {
      r.unsubscribe()
      message.destroy("analysis")
      setShowMask(false)
    }
  }, [currentScanParam$])

  // set roi, mask or result according to analysis state
  const updateResultByAysState = (id: string, item: AnalysisState) => {
    const initRoiMask = (
      roi: ImageRoi | null,
      mask: ImageMask | null,
      RoiEditState?: ValueState,
      MaskEditState?: ValueState,
    ) => {
      if (roi) {
        setRoi((prev) =>
          pipe(
            prev,
            D.set(item.ScanId, {
              ImageRoi: roi,
              EditState: RoiEditState ? RoiEditState : "init",
            }),
          ),
        )
      }
      if (mask) {
        setMask((prev) =>
          pipe(
            prev,
            D.set(item.ScanId, {
              ImageMask: mask,
              EditState: MaskEditState ? MaskEditState : "init",
            }),
          ),
        )
      }
    }
    match(item)
      .with({ Kind: "full-ays-ok" }, (vv) => {
        message.destroy("analysis")
        setShowMask(false)
        initRoiMask(vv.ImageRoi, vv.ImageMask)
        setResult((prev) => pipe(prev, D.set(id, vv.AnalysisResult)))
      })
      .with({ Kind: "full-ays-busy" }, (vv) => {
        message.loading({ key: "analysis", content: "正在分析中", duration: 0 })
        setShowMask(true)
        initRoiMask(vv.ImageRoi, vv.ImageMask)
      })
      .with({ Kind: "params-ays-busy" }, () => {
        message.loading({ key: "analysis", content: "正在分析中", duration: 0 })
      })
      .with({ Kind: "roi-ays-ok" }, (vv) => {
        if (Roi[id]?.EditState === "changed") {
          initRoiMask(vv.ImageRoi, vv.ImageMask, "updated")
        }
        initRoiMask(vv.ImageRoi, vv.ImageMask)
        setShowMask(false)
      })
      .with({ Kind: "params-ays-ok" }, (vv) => {
        if (Mask[id]?.EditState === "changed") {
          initRoiMask(vv.ImageRoi, vv.ImageMask, "init", "updated")
        }
        // init roi and mask if not exist
        if (!Roi[id]) {
          initRoiMask(vv.ImageRoi, vv.ImageMask)
        }
        setResult((prev) => pipe(prev, D.set(id, vv.AnalysisResult)))
        setShowMask(false)
      })
      .with(
        { Kind: "full-ays-fail" },
        { Kind: "roi-ays-fail" },
        { Kind: "params-ays-fail" },
        (vv) => {
          message.destroy("analysis")
          setShowMask(false)
          message.error("分析失败")
          // console.log(vv.ErrMsg)
        },
      )
      .otherwise(() => {
        setShowMask(false)
      })
  }

  // Backend push data
  useEffect(() => {
    const sub = analysisState$.subscribe({
      next(v) {
        console.log("analysis-state", v)
        setScanAnalysisResult((prev) => pipe(prev, D.set(currentScanId, v)))
        updateResultByAysState(currentScanId, v as AnalysisState)
        match(v.Kind)
          .with("roi-ays-ok", () => {
            submitParam()
          })
          .with("params-ays-ok", () => {
            message.destroy("analysis")
            message.success("分析完成")
          })
          .otherwise(() => {})
      },
    })
    return () => sub.unsubscribe()
  }, [analysisState$, currentScanId, Mask, Roi])

  // kind is roi-ays-ok, submit param
  const submitParam = () => {
    const setParam = async () => {
      return await analysisApiClient.calcBmdParams(
        {
          ImageRoi: pipe(
            currentRoi,
            O.flatMap((s) => O.fromNullable(s.ImageRoi)),
            O.toNullable,
          ),
          ImageMask: pipe(
            currentMask,
            O.map((s) => s.ImageMask),
            O.toNullable,
          ),
        },
        {
          params: {
            patientId,
            studyId,
            analysisId: pipe(
              currentAysState,
              O.map((s) => s.AnalysisId),
              O.getWithDefault(uuid.NIL),
            ),
            scanId: currentScanId,
            scanType: currentScanType,
          },
        },
      )
    }
    setParam()
      .then(() => {
        message.destroy("analysis")
        message.success("提交分析成功")
      })
      .catch((err) => {
        message.destroy("analysis")
        message.error("提交分析失败")
        console.log(err)
      })
  }
  return <></>
}

export const Analysis: FC<{
  patientId: string
  studyId: string
  protocolId: string
}> = ({ patientId, studyId, protocolId }) => {
  const [showSpin, setShowSpin] = useState(true)
  const [protocolDetail, setProtocolDetail] = useAtom(CurrentProtocolDetailAtom)
  const [currentScanId, setCurrentScanId] = useAtom(CurrentAnalysisScanIdAtom)
  const [currentScanType, setCurrentScanType] = useAtom(
    CurrentAnalysisScanTypeAtom,
  )
  const [showMask, setShowMask] = useState(false)
  const [images, setImages] = useState<ImageData>(D.makeEmpty())
  const reset = useSetAtom(resetAnalysisAtom)
  const operator = useAtomValue(OperatorAtom)
  const [analysisOperatorId, setAnalysisOperatorId] = useState("")
  const setSettingFunction = useSetAtom(SettingFunctionAtom)
  const setMouseEmpowerment = useSetAtom(CurrentMouseEmpowermentAtom)

  // 图像查看调整
  const viewStateHistory = useHistoryTravel<StateHistory>(undefined, 20)

  // 骨骼区域调整
  const boneStateHistory = useHistoryTravel<StateHistory>(undefined, 20)

  // 感兴趣区调整
  const interestStateHistory = useHistoryTravel<StateHistory>(undefined, 20)

  // 获取system设置
  useEffect(() => {
    const getProtocolTemplate = async () => {
      return await systemApiClient.getFunctional(undefined)
    }
    getProtocolTemplate()
      .then(setSettingFunction)
      .catch((err) => console.log(err))
  }, [])

  useEffect(() => {
    if (operator?.id) setAnalysisOperatorId(operator.id)
  }, [operator])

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
        setShowSpin(false)
        setCurrentScanId(currentScanId)
        setCurrentScanType(currentScanType as ProtocolType)
      })
      .catch((err) => {
        setProtocolDetail(null)
        setShowSpin(false)
        console.log(err.message)
      })
    return () => {
      setProtocolDetail(null)
      setShowSpin(false)
      message.destroy()
    }
  }, [])

  useEffect(() => {
    return () => {
      setCurrentScanId("")
      reset()
      viewStateHistory?.reset()
      boneStateHistory?.reset()
      interestStateHistory?.reset()
      message.destroy()
      setMouseEmpowerment("default")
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
              // console.log("t", t, img, unpack(img))
              setImages((prev) =>
                pipe(
                  prev,
                  t.low
                    ? D.set<ImageData, string, ImageState>(scanId, t.low)
                    : F.identity,
                  t.composition
                    ? D.set<ImageData, string, ImageState>(
                        scanId + "composition",
                        t.composition,
                      )
                    : F.identity,
                ),
              )
              // setImages((prev) => pipe(prev, D.set(scanId + "composition", t)))
            } catch (e) {
              console.error("parse double energy failed", e)
            }
          })
          .catch((e) => console.error("get image failed", e))
      }, F.ignore),
    )
  }, [currentScanId, images])

  const stepList = useMemo(() => {
    return pipe(
      protocolDetail,
      O.fromNullable,
      O.flatMap((s) =>
        s.scans.map(
          (v) =>
            ({
              id: v.scan.id,
              type: v.scan.scanType,
              title: v.scan?.name + "",
              status: "created" as "success" | "pending" | "created",
              isLine: false,
              isCurrent: v.scan.id === currentScanId,
            }) as ScanStepItem,
        ),
      ),
      O.getWithDefault([] as ScanStepItem[]),
      A.deepFlat,
      F.toMutable,
    )
  }, [protocolDetail, currentScanId])

  // useEffect(() => {
  //   return () => {
  //     // 退出分析发送结束分析
  //     const ids = pipe(
  //       stepList,
  //       A.map((v) => v.id),
  //     )
  //     console.log("exit", ids, currentAysState)
  //     from(ids).subscribe({
  //       next: (v) => {
  //         if (O.isNone(v)) {
  //           message.info("退出失败")
  //         } else {
  //           const end = async () => {
  //             return await analysisApiClient.finishedAnalysis(undefined, {
  //               params: {
  //                 analysisId: pipe(
  //                   currentAysState,
  //                   O.map((s) => s.AnalysisId),
  //                   O.getWithDefault(uuid.NIL),
  //                 ),
  //                 scanId: v,
  //               },
  //             })
  //           }
  //           end().catch((err) => console.log(err))
  //         }
  //       },
  //     })
  //   }
  // }, [])

  const allScanIdTypeList = useMemo(() => {
    return pipe(
      protocolDetail,
      O.fromNullable,
      O.flatMap((s) =>
        s.scans.map((v) => ({
          id: v.scan.id,
          type: v.scan.scanType ? v.scan.scanType : "",
        })),
      ),
      O.getWithDefault([] as { id: string; type: string }[]),
      A.deepFlat,
      F.toMutable,
    )
  }, [protocolDetail])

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

  const [scanIds, setScanIds] = useState<
    { index: number; id: string; type: string }[]
  >([])
  useEffect(() => {
    const ss =
      protocolDetail?.scans
        .map((s) => ({
          index: s.index,
          id: s.scan.id,
          type: s.scan.scanType || "",
        }))
        .sort((a, b) => a.index - b.index) ||
      ([] as { index: number; id: string; type: string }[])

    if (!deepEqual(scanIds, ss)) {
      console.log("scan ids updated", ss)
      setScanIds(ss)
    }
  }, [protocolDetail, scanIds])

  return (
    <Spin size="large" tip="加载中..." spinning={!protocolDetail && showSpin}>
      <CleanUp scanIds={stepList.map((v) => v.id)} />
      <div className={csn(style.main, "flex")}>
        <div className={csn(style.left, "flex column")}>
          <StudyInformation
            studyId={studyId}
            closeSpin={() => {
              setShowSpin(false)
            }}
          />
          <div className={style.imageList}>
            <div className={style.theme}>影像列表</div>
            <div className={csn(style.step, "step")}>
              <StepLine
                // forearm false
                isAnalysisPage={false}
                stepList={stepList as ScanStepItem[]}
                isShowStatus={false}
                currentScanId={currentScanId}
                onSelect={(id) => setCurrentScanId(id)}
                onSelectType={(type) =>
                  setCurrentScanType(type as ProtocolType)
                }
              />
            </div>
          </div>
          {/* <div className={style.params}>
            <Params
              scan={scan as ScanItem}
              analysisOperatorId={analysisOperatorId}
              setAnalysisOperatorId={setAnalysisOperatorId}
            />
          </div> */}
        </div>
        <div className={style.content}>
          <div className={csn(style.top, "flex a-center")}>
            <div className={style.auxiliary}>
              {scanIds.map((s) => {
                const isFullBody = s.type === "FullBody"
                return (
                  <div
                    key={s.id}
                    className={
                      s.id === currentScanId
                        ? csn(style.auxiliaryBox)
                        : "hidden"
                    }
                  >
                    <CurrentView
                      scanId={s.id}
                      image={images[s.id]}
                      isFullBody={isFullBody}
                      compositionImage={images[s.id + "composition"]}
                      showMask={showMask}
                      viewStateHistory={viewStateHistory}
                      boneStateHistory={boneStateHistory}
                      interestStateHistory={interestStateHistory}
                    ></CurrentView>
                  </div>
                )
              })}
            </div>
            <div className={style.followUp}>
              <CurrentAnalysis
                studyId={studyId}
                protocolId={protocolId}
                patientId={patientId}
              />
            </div>
          </div>
          <div className={style.control}>
            <RoiTools
              showMask={showMask}
              studyId={studyId}
              patientId={patientId}
              analysisOperatorId={analysisOperatorId}
              stepList={stepList as ScanStepItem[]}
              viewStateHistory={viewStateHistory}
              boneStateHistory={boneStateHistory}
              interestStateHistory={interestStateHistory}
            />
          </div>
        </div>
      </div>
      <ListenAysState
        allScanIdTypeList={allScanIdTypeList}
        patientId={patientId}
        studyId={studyId}
        protocolId={protocolId}
        setShowMask={setShowMask}
      />
    </Spin>
  )
}

const CleanUp: FC<{ scanIds: string[] }> = ({ scanIds }) => {
  const scanRef = useRef(scanIds)

  useEffect(() => {
    scanRef.current = scanIds
  }, [scanIds])

  useEffect(() => {
    return () => {
      // console.log("Clean Up!!!!", scanRef.current)
      const a = scanRef.current.map((id) =>
        analysisApiClient.finishedAnalysis(undefined, {
          params: {
            analysisId: uuid.NIL,
            scanId: id,
          },
        }),
      )
      Promise.all(a).catch(console.error)
    }
  }, [scanRef])

  return <></>
}
