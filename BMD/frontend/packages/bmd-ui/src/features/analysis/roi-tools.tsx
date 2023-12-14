import { analysisApiClient, IgnoredSpinesType } from "@api/analysis-api.ts"
import BrushIcon from "@assets/icons/analysis/brush.svg"
import CompleteIcon from "@assets/icons/analysis/complete.svg"
import DefaultIcon from "@assets/icons/analysis/default.svg"
import EndIcon from "@assets/icons/analysis/end.svg"
import MoveIcon from "@assets/icons/analysis/move.svg"
import PointerIcon from "@assets/icons/analysis/pointer.svg"
import ReductionIcon from "@assets/icons/analysis/reduction.svg"
import ReportIcon from "@assets/icons/analysis/report.svg"
import RevokeIcon from "@assets/icons/analysis/revoke.svg"
import RoiCrosshairIcon from "@assets/icons/analysis/roi-crosshair.svg"
import RoiMoveIcon from "@assets/icons/analysis/roi-move.svg"
import RoiNotAllowedIcon from "@assets/icons/analysis/roi-not-allowed.svg"
import RoiRelodingIcon from "@assets/icons/analysis/roi-reloding.svg"
import RoiRideIcon from "@assets/icons/analysis/roi-ride.svg"
import RoiTextIcon from "@assets/icons/analysis/roi-text.svg"
import SaveIcon from "@assets/icons/analysis/save.svg"
import SizeIcon from "@assets/icons/analysis/size.svg"
import {
  BrushSizeAtom,
  CurrEditAreaAtom,
  CurrEditAreaState,
  CurrentAnalysisScanIdAtom,
  CurrentAnalysisScanTypeAtom,
  CurrentAysStateAtom,
  CurrentMaskAtom,
  CurrentMouseEmpowermentAtom,
  CurrentProtocolDetailAtom,
  CurrentRoiAtom,
  CurrentZone,
  FollowUpComparisonDataAtom,
  IgnoredSpinesAtom,
  IsDrawRoiAtom,
  MaskAtom,
  ResultAtom,
  RoiAtom,
  SetCurrentMaskStateAtom,
  UndoRedoAtom,
} from "@atoms/analysis/analysis-atom"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom"
import {
  MouseEmpowerment,
  isMouseOnBrush,
  mouseEmpowermentOnBrushMap,
} from "@features/image/empowerment/empowerment"
import { ScanStepItem } from "@features/inspect/scan-queue"
import { A, AO, D, O, S, pipe } from "@mobily/ts-belt"
import style from "@styles/features/analysis/roi-tools.module.scss"
import { Button, Popconfirm, Radio, Slider, message, Modal } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import React, { FC, useEffect, useMemo, useRef, useState } from "react"
import { concat, concatAll, EMPTY, from, of, switchMap } from "rxjs"
import { P, match } from "ts-pattern"
import * as uuid from "uuid"
import { useLocation } from "wouter"
import ExcludeRoi from "@features/analysis/excludeRoi.tsx"
import { HistoryTravel, StateHistory } from "@pages/analysis/analysis"
import { CameraRecordAtom } from "@atoms/study/protocol-scan-atom.ts"

export const RoiTools: FC<{
  studyId: string
  patientId: string
  analysisOperatorId: string
  stepList: ScanStepItem[]
  showMask: boolean
  stateHistory: HistoryTravel<StateHistory>
}> = ({
  studyId,
  patientId,
  analysisOperatorId,
  stepList,
  showMask,
  stateHistory,
}) => {
  const [location, setLocation] = useLocation()
  const [mouseEmpowerment, setMouseEmpowerment] = useAtom(
    CurrentMouseEmpowermentAtom,
  )
  const [brushSize, setBrushSize] = useAtom(BrushSizeAtom)
  const [undoRedoState, setUndoRedoState] = useAtom(UndoRedoAtom)
  const [currZone, setCurrZone] = useAtom(CurrentZone)

  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)

  const [currentRoi, setCurrentRoi] = useAtom(CurrentRoiAtom)
  const currentMask = useAtomValue(CurrentMaskAtom)
  const currentIgnoredSpines = useAtomValue(IgnoredSpinesAtom)
  const setCurrentMaskState = useSetAtom(SetCurrentMaskStateAtom)

  const currentAysState = useAtomValue(CurrentAysStateAtom)
  const [currentScanType, setCurrentScanType] = useAtom(
    CurrentAnalysisScanTypeAtom,
  )
  const [selectedPatientIds, setSelectedPatientIds] = useAtom(
    SelectedPatientStudyAtom,
  )
  const [followUpComparisonData, setFollowUpComparisonData] = useAtom(
    FollowUpComparisonDataAtom,
  )
  const [allRoi, setAllRoi] = useAtom(RoiAtom)
  const [allMask, setAllMask] = useAtom(MaskAtom)
  const allScanAysResult = useAtomValue(ResultAtom)
  const [isToReport, setIsToReport] = useState(false)
  const [protocolDetail, setProtocolDetail] = useAtom(CurrentProtocolDetailAtom)
  const [currentScanIsAnalysed, setCurrentScanIsAnalysed] = useState<
    Record<string, boolean>
  >(D.makeEmpty())
  const [currEditArea, setCurrEditArea] = useAtom(CurrEditAreaAtom)

  useEffect(() => {
    pipe(
      protocolDetail,
      O.fromNullable,
      O.flatMap((s) =>
        s.scans.map((v) => {
          if (
            v.scan.id &&
            !pipe(currentScanIsAnalysed, D.keys, A.includes(currentScanId))
          ) {
            setCurrentScanIsAnalysed((prev) =>
              pipe(
                prev,
                D.set(
                  v.scan.id,
                  selectedPatientIds?.isAnalysed === true ? true : false,
                ),
              ),
            )
          }
        }),
      ),
    )
  }, [protocolDetail, currentScanId])

  const submitRoi = () => {
    const setRoi = async () => {
      return await analysisApiClient.calcImageRoiAndMask(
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
            patientId: patientId,
            studyId: studyId,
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
    setRoi().catch((err) => console.log(err.message))
  }
  const submitParam = () => {
    const setParam = async () => {
      return await analysisApiClient.calcBmdParams(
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
          IgnoredSpines: currentIgnoredSpines as IgnoredSpinesType,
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
        // console.log("提交参数成功")
        setCurrentRoi((r) => (r ? { ...r, EditState: "updated" } : r))

        setCurrentMaskState("updated")

        // 清空撤销的stateHistory
        stateHistory.reset()
        // 清空当前操作区域的atom
        setCurrEditArea("View")
        // 清空鼠标选择事件
        setMouseEmpowerment("default")
      })
      .catch((err) => {
        message.destroy("renal-analyzing")
        message.error("提交分析失败")
        console.log(err)
      })
  }

  const analysisFull = (analysisId: string, isUploadMask: boolean) => {
    const submit = AO.make(
      analysisApiClient.analysisFull(
        {
          ImageRoi: pipe(
            currentRoi,
            O.map((s) => s.ImageRoi),
            O.toNullable,
          ),
          ImageMask: isUploadMask
            ? pipe(
                currentMask,
                O.map((s) => s.ImageMask),
                O.toNullable,
              )
            : null,
          IgnoredSpines: currentIgnoredSpines as IgnoredSpinesType,
        },
        {
          params: {
            patientId,
            studyId,
            analysisId,
            scanId: currentScanId,
            scanType: currentScanType,
          },
        },
      ),
    )
    return pipe(submit, (o) =>
      o.then(() => {
        // 清空撤销的stateHistory
        stateHistory.reset()
        // 清空当前操作区域的atom
        setCurrEditArea("View")
        // 清空鼠标选择事件
        setMouseEmpowerment("default")
        return o
      }),
    )
  }

  //when roi or mask is changed, submit roi; or submit param only
  const submit = () => {
    const analysisId = pipe(
      currentAysState,
      O.map((s) => s.AnalysisId),
      O.getWithDefault(uuid.NIL),
    )

    // submit full or param conditionally
    // if only ROI changed, some scan type need recalculate roi and param, while others only need recalculate param
    // if mask changed, then both ROI and param need to be recalculated
    // so if mask is not changed, do not upload mask
    match([currentScanType, currentRoi, currentMask])
      .with(
        // only ROI changed and need to recalculate roi and param
        [
          P.union("LeftFemur", "RightFemur"),
          { EditState: "changed" },
          P.not({ EditState: "changed" }),
        ],
        () => {
          analysisFull(analysisId, false)
            .then(() => {
              // 清空撤销的stateHistory
              stateHistory.reset()
              // 清空当前操作区域的atom
              setCurrEditArea("View")
              // 清空鼠标选择事件
              setMouseEmpowerment("default")
            })
            .catch((err) => {
              message.destroy("renal-analyzing")
              message.error("提交分析失败")
              console.log(err)
            })
        },
      )
      .with(
        // only ROI changed but do not need to recalculate roi, just recalculate param
        [
          P.not(P.union("LeftFemur", "RightFemur")),
          { EditState: "changed" },
          P.not({ EditState: "changed" }),
        ],
        () => {
          submitParam()
        },
      )
      .with(
        // mask changed, will regenerate ROI, any changes to ROI will be cleared
        [P._, P._, { EditState: "changed" }],
        () => {
          analysisFull(analysisId, true)
            .then(() => {
              // 清空撤销的stateHistory
              stateHistory.reset()
              // 清空当前操作区域的atom
              setCurrEditArea("View")
              // 清空鼠标选择事件
              setMouseEmpowerment("default")
            })
            .catch((err) => {
              message.destroy("renal-analyzing")
              message.error("提交分析失败")
              console.log(err)
            })
        },
      )

    // match(currentScanType)
    //   .with(P.union("FullBody", "LateralSpine"), () => {
    //     submitParam()
    //   })
    //   .otherwise(() => {
    //     analysisFull(analysisId)
    //       .then(() => {
    //         // 清空撤销的stateHistory
    //         stateHistory.reset()
    //         // 清空当前操作区域的atom
    //         setCurrEditArea("")
    //         // 清空鼠标选择事件
    //         setMouseEmpowerment("default")
    //       })
    //       .catch((err) => {
    //         message.destroy("renal-analyzing")
    //         message.error("提交分析失败")
    //         console.log(err)
    //       })
    //   })
  }

  const saveScanAnalysisResult = (scanId: string) => {
    const analysisResult = pipe(allScanAysResult, D.get(scanId))
    const roi = pipe(allRoi, D.get(scanId))
    const mask = pipe(allMask, D.get(scanId))
    const p = pipe(
      analysisResult,
      O.zip(roi),
      O.map(([result, roi]) => {
        return {
          ImageRoi: roi.ImageRoi,
          ImageMask: pipe(
            mask,
            O.map((v) => v.ImageMask),
            O.toNullable,
          ),
          AnalysisResult: result,
        }
      }),
      O.map((v) => {
        return AO.make(
          analysisApiClient.saveAnalysisResult(v, {
            params: {
              analysisId: v.AnalysisResult.AnalysisId,
              scanId: scanId,
              operatorId: analysisOperatorId, // todo: get operator id
            },
          }),
        )
      }),
      O.getWithDefault(AO.make(new Promise((resolve, reject) => {}))),
    )
    return p
  }

  const finishedDisabled = useMemo(() => {
    return match([
      currentAysState?.Kind,
      currentMask?.EditState,
      currentRoi?.EditState,
    ])
      .with(
        [
          P.union("full-ays-ok", "roi-ays-ok", "params-ays-ok"),
          "changed",
          P.any,
        ],
        [
          P.union("full-ays-ok", "roi-ays-ok", "params-ays-ok"),
          P.any,
          "changed",
        ],
        [
          P.union("full-ays-fail", "roi-ays-fail", "params-ays-fail"),
          P.any,
          P.any,
        ],
        () => false,
      )
      .otherwise(() => true)
  }, [currentAysState, currentMask?.EditState, currentRoi?.EditState])

  const saveAnalysis = async () => {
    if (S.isEmpty(analysisOperatorId)) return message.info("请选择分析医师")
    const lx = pipe(
      stepList,
      A.map((v) => from(saveScanAnalysisResult(v.id))),
      (v) => concat([...v]).pipe(concatAll()),
    )

    lx.subscribe({
      next: (v) => {
        if (O.isNone(v)) {
          message.error("保存失败", 3)
          // 修改了点击保存进行分析后修改状态为saved
        } else {
          message.success("保存成功", 3)
          setSelectedPatientIds((prev) => pipe(prev, D.set("isAnalysed", true)))
          if (allRoi && allRoi[currentScanId]?.EditState === "updated") {
            setAllRoi((prev) =>
              pipe(
                prev,
                D.set(currentScanId, {
                  ImageRoi: prev[currentScanId]?.ImageRoi,
                  EditState: "saved",
                }),
              ),
            )
          }
          if (allMask && allMask[currentScanId]?.EditState === "updated") {
            setAllMask((prev) =>
              pipe(
                prev,
                D.set(currentScanId, {
                  ImageMask: prev[currentScanId]?.ImageMask,
                  EditState: "saved",
                }),
              ),
            )
          }
        }
      },
    })
  }

  // first analysis and saved
  useEffect(() => {
    if (
      allRoi[currentScanId]?.EditState === "init" &&
      !currentScanIsAnalysed[currentScanId] &&
      analysisOperatorId
    ) {
      saveScanAnalysisResult(currentScanId)
        .then(() => {
          setCurrentScanIsAnalysed((prev) =>
            pipe(prev, D.set(currentScanId, true)),
          )
          setSelectedPatientIds((prev) => pipe(prev, D.set("isAnalysed", true)))
          console.log("first saved")
        })
        .catch((err) => console.log("first saved error" + err.msg))
    }
  }, [
    allRoi[currentScanId],
    currentScanIsAnalysed,
    currentScanId,
    analysisOperatorId,
  ])

  const cancelTitle = useMemo(() => {
    return match(allMask[currentScanId]?.EditState)
      .with("changed", () => "未点击完成，是否结束分析？")
      .with("updated", () => "未点击保存，是否结束分析？")
      .otherwise(() => "是否结束分析？")
  }, [allMask[currentScanId]?.EditState, currentScanId])

  const onCancel = () => {
    setSelectedPatientIds((prev) => pipe(prev, D.set("isAnalysed", true)))
    setLocation("/patient-list")
  }

  useEffect(() => {
    if (!isToReport) return
    match([
      currentAysState?.Kind,
      currentMask?.EditState,
      currentRoi?.EditState,
    ])
      .with(
        ["full-ays-fail", P._, P._],
        ["params-ays-fail", P._, P._],
        ["roi-ays-fail", P._, P._],
        () => {
          setIsToReport(false)
          setLocation("/report/" + studyId)
        },
      )
      .with([P._, "changed", P._], [P._, P._, "changed"], () => {
        submit()
      })
      .with([P._, "updated", P._], [P._, P._, "updated"], () => {
        saveAnalysis()
      })
      .with([P._, "saved", P._], [P._, P._, "saved"], () => {
        setIsToReport(false)
        setTimeout(() => setLocation("/report/" + studyId), 1500)
      })
      .otherwise(() => {
        setSelectedPatientIds((prev) => pipe(prev, D.set("isAnalysed", true)))
        setIsToReport(false)
        setLocation("/report/" + studyId)
      })
  }, [currentAysState?.Kind, currentMask, currentRoi, isToReport])

  const saveDisabled = useMemo(() => {
    return match([
      currentAysState?.Kind,
      currentScanIsAnalysed[currentScanId],
      currentMask?.EditState,
      currentRoi?.EditState,
    ])
      .with(
        [P._, false, P._, P._],
        [P._, P._, "changed", P._],
        [P._, P._, "saved", P._],
        [P._, P._, P._, "changed"],
        [P._, P._, P._, "saved"],
        ["full-ays-fail", P._, P._, P._],
        ["params-ays-fail", P._, P._, P._],
        ["roi-ays-fail", P._, P._, P._],
        () => true,
      )
      .otherwise(() => false)
  }, [
    currentAysState?.Kind,
    currentScanIsAnalysed[currentScanId],
    currentAysState,
    currentMask?.EditState,
    currentRoi?.EditState,
  ])

  useEffect(() => {
    setMouseEmpowerment(
      (_) => stateHistory.value?.mouseEmpowerment ?? "default",
    )
  }, [stateHistory.value])

  const getStatus = async () => {
    return await analysisApiClient.getStatus({
      responseType: "arraybuffer",
      params: { scanId: currentScanId },
    })
  }

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={csn(style.left)}>
        <div className={showMask ? style.mask : "hidden"}></div>
        <div className={csn(style.top, "flex a-center")}>
          <ImageSetting
            mouseEmpowerment={mouseEmpowerment}
            setMouseEmpowerment={setMouseEmpowerment}
            stateHistory={stateHistory}
            currEditArea={currEditArea}
          />
          <BonesSetting
            setMouseEmpowerment={setMouseEmpowerment}
            brushSize={brushSize}
            setBrushSize={setBrushSize}
            mouseEmpowerment={mouseEmpowerment}
            stateHistory={stateHistory}
            currEditArea={currEditArea}
          />
          <InterestSetting
            mouseEmpowerment={mouseEmpowerment}
            setMouseEmpowerment={setMouseEmpowerment}
            stateHistory={stateHistory}
            currEditArea={currEditArea}
          />
        </div>
        <div className={csn(style.bottom, "flex a-center j-center")}>
          <Button
            className={style.btn}
            disabled={mouseEmpowerment === "default"}
            onClick={(e) => {
              console.log("undo")
              // setCurrZone("")
              setUndoRedoState((x) => ({
                state: "undo",
                version: x.version + 1,
              }))
            }}
          >
            <RevokeIcon />
            撤销
          </Button>
          <Button
            disabled={mouseEmpowerment === "default"}
            className={style.btn}
            onClick={(e) => {
              getStatus().then((res) => {
                stateHistory.reset()
                match(res)
                  .with(
                    {
                      Kind: P.union(
                        "full-ays-ok",
                        "roi-ays-ok",
                        "params-ays-ok",
                      ),
                    },
                    (result) => {
                      result.ImageRoi &&
                        setAllRoi((prev) =>
                          pipe(
                            prev,
                            D.set(currentScanId, {
                              ImageRoi: result.ImageRoi,
                              EditState: "init",
                            }),
                          ),
                        )
                      result.ImageMask &&
                        setAllMask((prev) =>
                          pipe(
                            prev,
                            D.set(currentScanId, {
                              ImageMask: result.ImageMask,
                              EditState: "init",
                            }),
                          ),
                        )
                    },
                  )
                  .otherwise(() => {})
              })
            }}
          >
            <ReductionIcon />
            还原
          </Button>
          <Button
            className={style.btn}
            disabled={finishedDisabled}
            onClick={() => {
              //todo: when roi or mask is changed, submit roi; or submit param only
              submit()
            }}
          >
            <CompleteIcon />
            完成
          </Button>
        </div>
      </div>
      <div className={csn(style.right, "flex a-center column j-center")}>
        <Button
          className={style.btn}
          onClick={saveAnalysis}
          disabled={saveDisabled}
        >
          <SaveIcon />
          保存结果
        </Button>
        <Button className={style.btn} onClick={() => setIsToReport(true)}>
          <ReportIcon />
          打印报告
        </Button>
        <Popconfirm
          title={cancelTitle}
          onConfirm={onCancel}
          okText="确认"
          cancelText="取消"
        >
          <Button className={style.btn}>
            <EndIcon />
            结束分析
          </Button>
        </Popconfirm>
      </div>
    </div>
  )
}

const ImageSetting = ({
  mouseEmpowerment,
  setMouseEmpowerment,
  stateHistory,
  currEditArea,
}: {
  mouseEmpowerment: MouseEmpowerment
  setMouseEmpowerment: (u: (a: MouseEmpowerment) => MouseEmpowerment) => void
  stateHistory: HistoryTravel<StateHistory>
  currEditArea: CurrEditAreaState
}) => {
  const [isDrawRoi, setDrawRoi] = useAtom(IsDrawRoiAtom)
  return (
    <div
      className={csn(
        style.image,
        style.topItem,
        "flex column a-center j-between",
      )}
    >
      <div
        className={currEditArea !== "View" ? style.imageMask : "hidden"}
      ></div>
      <div className={style.theme}>图像查看调整</div>
      <div className={csn(style.btns, "flex a-center")}>
        <Button
          className={csn(
            style.btn,
            (stateHistory.value?.mouseEmpowerment ?? mouseEmpowerment) ===
              "pointer"
              ? style.active
              : "",
          )}
          onClick={(e) => {
            stateHistory.setValue({
              ...stateHistory.value,
              mouseEmpowerment: "pointer",
            })
            setMouseEmpowerment((_) => "pointer")
          }}
        >
          <DefaultIcon />
        </Button>
        <Button
          className={csn(
            style.btn,
            style.outline,
            (stateHistory.value?.mouseEmpowerment ?? mouseEmpowerment) ===
              "scale"
              ? style.active
              : "",
          )}
          onClick={(e) => {
            stateHistory.setValue({
              ...stateHistory.value,
              mouseEmpowerment: "scale",
            })

            setMouseEmpowerment((_) => "scale")
          }}
        >
          <PointerIcon />
        </Button>
        <Button
          className={csn(
            style.btn,
            (stateHistory.value?.mouseEmpowerment ?? mouseEmpowerment) ===
              "move"
              ? style.active
              : "",
          )}
          onClick={(e) => {
            stateHistory.setValue({
              ...stateHistory.value,
              mouseEmpowerment: "move",
            })
            setMouseEmpowerment((_) => "move")
          }}
        >
          <MoveIcon />
        </Button>
      </div>
      <div></div>
      {/* <Button className={style.settings} onClick={() => setDrawRoi(!isDrawRoi)}>
        高级设置
      </Button> */}
    </div>
  )
}

const BonesSetting = ({
  setMouseEmpowerment,
  setBrushSize,
  brushSize,
  mouseEmpowerment,
  stateHistory,
  currEditArea,
}: {
  setMouseEmpowerment: (u: (a: MouseEmpowerment) => MouseEmpowerment) => void
  setBrushSize: (u: (a: number) => number) => void
  brushSize: number
  mouseEmpowerment: MouseEmpowerment
  stateHistory: HistoryTravel<StateHistory>
  currEditArea: CurrEditAreaState
}) => {
  return (
    <div
      className={csn(
        style.bones,
        style.topItem,
        "flex column a-center j-between",
      )}
    >
      <div
        className={currEditArea === "Interest" ? style.boneMask : "hidden"}
      ></div>
      <div className={style.theme}>骨骼区域调整</div>
      <div className={csn(style.btns, "flex a-center")}>
        <Button
          className={csn(
            style.btn,
            style.outline,
            style.active,
            isMouseOnBrush(mouseEmpowerment),
          )}
        >
          <BrushIcon />
        </Button>
        {/* <Button className={style.btn}>
          <SizeIcon />
        </Button> */}
      </div>
      <div className={csn(style.brush, "flex a-center")}>
        <div className={style.brushItem}>
          <div className={style.title}>笔刷类型</div>

          <Radio.Group
            className={style.radio}
            onChange={(e) => {
              console.log(e.target.value)
              stateHistory.setValue({
                ...stateHistory.value,
                mouseEmpowerment: e.target.value,
              })
              setMouseEmpowerment((x) => e.target.value)
            }}
            value={stateHistory.value?.mouseEmpowerment ?? mouseEmpowerment}
            options={Object.keys(mouseEmpowermentOnBrushMap).map((k) => ({
              label: k,
              value: mouseEmpowermentOnBrushMap[k]!.type,
            }))}
          />
        </div>
        <div className={style.brushItem}>
          <div className={style.title}>笔刷大小</div>
          <Slider
            className={style.slider}
            marks={{ 1: "小", 50: "中", 100: "大" }}
            min={1}
            max={100}
            step={1}
            defaultValue={37}
            value={brushSize * 2 - 1}
            onChange={(x) => {
              setBrushSize((b) => (x + 1) * 0.5)
            }}
          />
          <Button className={style.btn}>默认值</Button>
        </div>
      </div>
    </div>
  )
}

const InterestSetting = ({
  setMouseEmpowerment,
  mouseEmpowerment,
  stateHistory,
  currEditArea,
}: {
  mouseEmpowerment: MouseEmpowerment
  setMouseEmpowerment: (u: (a: MouseEmpowerment) => MouseEmpowerment) => void
  stateHistory: HistoryTravel<StateHistory>
  currEditArea: CurrEditAreaState
}) => {
  const [currZone, setCurrZone] = useAtom(CurrentZone)
  const currentRoi = useAtomValue(CurrentRoiAtom)
  const excludeRef = useRef<{ handleOpen: () => void }>(null)

  return (
    <div
      className={csn(
        style.interest,
        style.topItem,
        "flex a-center column j-between",
      )}
    >
      <div
        className={currEditArea === "Bone" ? style.interestMask : "hidden"}
      ></div>
      <div className={style.theme}>感兴趣区调整</div>
      <div className={csn(style.btns, "flex a-center wrap j-around")}>
        <Button
          className={csn(
            style.btn,
            mouseEmpowerment === "update" ? style.active : "",
          )}
          onClick={(e) => {
            setCurrZone("")
            stateHistory.setValue({
              ...stateHistory.value,
              mouseEmpowerment: "update",
            })
            setMouseEmpowerment((x) => "update")
          }}
        >
          <RoiCrosshairIcon />
        </Button>
        {[
          "left-femur-roi", // 左侧股骨
          "right-femur-roi", // 右侧股骨
          "orthostatic-spine-roi", // 正位脊柱
          "forearm-roi", // 前臂
          "lateral-spine-roi", // 侧位脊柱
          "orthopedic-hip-roi", // 矫形髋
          "orthopedic-knee-roi", // 矫形膝
        ].includes(currentRoi?.ImageRoi.Kind ?? "") && (
          <Button
            className={csn(
              style.btn,
              mouseEmpowerment === "rotate" ? style.active : "",
            )}
            onClick={(e) => {
              setCurrZone("")
              stateHistory.setValue({
                ...stateHistory.value,
                mouseEmpowerment: "rotate",
              })
              setMouseEmpowerment((x) => "rotate")
            }}
          >
            <RoiRelodingIcon />
          </Button>
        )}

        {currentRoi?.ImageRoi.Kind === "orthostatic-spine-roi" && (
          <>
            <Button
              className={csn(
                style.btn,
                mouseEmpowerment === "exclude" ? style.active : "",
              )}
              onClick={(e) => {
                excludeRef.current?.handleOpen()
                setCurrZone("")
                stateHistory.setValue({
                  ...stateHistory.value,
                  mouseEmpowerment: "exclude",
                })
                setMouseEmpowerment((x) => "exclude")
              }}
            >
              <RoiNotAllowedIcon />
            </Button>
            <ExcludeRoi ref={excludeRef} />
          </>
        )}
      </div>
      <Button
        className={csn(
          style.roi,
          mouseEmpowerment === "copy" ? style.active : "",
        )}
        onClick={(e) => {
          setMouseEmpowerment((x) => "copy")
        }}
      >
        复制随访ROI
      </Button>
    </div>
  )
}
