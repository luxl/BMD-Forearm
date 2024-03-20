import { SearchOutlined } from "@ant-design/icons"
import { analysisApiClient, IgnoredSpinesType } from "@api/analysis-api.ts"
import BrushIcon from "@assets/icons/analysis/brush.svg"
import CompleteIcon from "@assets/icons/analysis/complete.svg"
import DefaultIcon from "@assets/icons/analysis/default.svg"
import EndIcon from "@assets/icons/analysis/end.svg"
import MoveIcon from "@assets/icons/analysis/move.svg"
import RoiMoveAllIcon from "@assets/icons/analysis/moveAll.svg"
import PointerIcon from "@assets/icons/analysis/pointer.svg"
import ReductionIcon from "@assets/icons/analysis/reduction.svg"
import ReportIcon from "@assets/icons/analysis/report.svg"
import RevokeIcon from "@assets/icons/analysis/revoke.svg"
import RoiCrosshairIcon from "@assets/icons/analysis/roi-crosshair.svg"
import RoiNotAllowedIcon from "@assets/icons/analysis/roi-not-allowed.svg"
import RoiRelodingIcon from "@assets/icons/analysis/roi-reloding.svg"
import SaveIcon from "@assets/icons/analysis/save.svg"
import {
  AnalysisResultAtom,
  BrushSizeAtom,
  CurrentAnalysisScanIdAtom,
  CurrentAnalysisScanTypeAtom,
  CurrentAysStateAtom,
  CurrentMaskAtom,
  CurrentMouseEmpowermentAtom,
  CurrentProtocolDetailAtom,
  CurrentRoiAtom,
  currentTileWindowAtom,
  currentViewColorAtom,
  CurrentZone,
  FollowUpComparisonDataAtom,
  HistorySelectedStudyScanIdAtom,
  IgnoredSpinesAtom,
  IsDrawRoiAtom,
  MaskAtom,
  RoiAtom,
  SetCurrentMaskStateAtom,
  showBoneEdgeAtom,
  UndoRedoAtom,
} from "@atoms/analysis/analysis-atom"
import {
  ActivationStatusAtom,
  IsAdminAtom,
} from "@atoms/maintenance/maintenance-atom"
import { SelectedPatientStudyAtom } from "@atoms/patient/patient-atom"
import { useActivationWithDefaultFail } from "@features/activation/activation-hook.ts"
import ExcludeRoi from "@features/analysis/excludeRoi.tsx"
import {
  isMouseOnBrush,
  MouseEmpowerment,
  mouseEmpowermentOnBrushMap,
} from "@features/image/empowerment/empowerment"
import { ScanStepItem } from "@features/inspect/scan-queue"
import { A, AO, D, O, pipe, S } from "@mobily/ts-belt"
import { HistoryTravel, StateHistory } from "@pages/analysis/analysis"
import { ImageRoi } from "@schema/analysis/analysis-roi-schema.ts"
import style from "@styles/features/analysis/roi-tools.module.scss"
import {
  Button,
  InputNumber,
  message,
  Popconfirm,
  Radio,
  Slider,
  Switch,
} from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { concat, concatAll, from } from "rxjs"
import { match, P } from "ts-pattern"
import * as uuid from "uuid"
import { useLocation } from "wouter"

export const RoiTools: FC<{
  studyId: string
  patientId: string
  analysisOperatorId: string
  stepList: ScanStepItem[]
  showMask: boolean
  viewStateHistory?: HistoryTravel<StateHistory>
  boneStateHistory?: HistoryTravel<StateHistory>
  interestStateHistory?: HistoryTravel<StateHistory>
}> = ({
  studyId,
  patientId,
  analysisOperatorId,
  stepList,
  showMask,
  viewStateHistory,
  boneStateHistory,
  interestStateHistory,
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
  const allScanAysResult = useAtomValue(AnalysisResultAtom)
  const [isToReport, setIsToReport] = useState(false)
  const [protocolDetail, setProtocolDetail] = useAtom(CurrentProtocolDetailAtom)
  const [currentScanIsAnalysed, setCurrentScanIsAnalysed] = useState<
    Record<string, boolean>
  >(D.makeEmpty())
  const [ignoredSpines, setIgnoredSpines] = useAtom(IgnoredSpinesAtom)
  const activationStatus = useAtomValue(ActivationStatusAtom)
  const isAdmin = useAtomValue(IsAdminAtom)
  const [isDrawRoi, setDrawRoi] = useAtom(IsDrawRoiAtom)
  const [openReport, setOpenReport] = useState(false)
  const [condition, setCondition] = useState(true)
  const [viewType, setViewType] = useState<"ImageSetting" | "AdvancedSetting">(
    "ImageSetting",
  )

  const activateStatusHandler = useActivationWithDefaultFail()

  useEffect(() => {
    return () => {
      setBrushSize(25)
      setUndoRedoState((x) => ({ state: "none", version: 0 }))
    }
  }, [])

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

  // 完成后回调事件 （关于撤销-完成之后需清除的）
  const submitCallback = () => {
    // 清空撤销的stateHistory
    viewStateHistory?.reset()
    boneStateHistory?.reset()
    interestStateHistory?.reset()
    // 清空鼠标选择事件
    setMouseEmpowerment("default")
  }

  const submitRoi = (isUploadMask: boolean) => {
    const setRoi = async () => {
      return await analysisApiClient.calcImageRoiAndMask(
        {
          ImageRoi: pipe(
            currentRoi,
            O.flatMap((s) => O.fromNullable(s.ImageRoi)),
            O.toNullable,
          ),
          ImageMask: isUploadMask
            ? pipe(
                currentMask,
                O.map((s) => s.ImageMask),
                O.toNullable,
              )
            : null,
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
      })
      .catch((err) => {
        message.destroy("analysis")
        message.error("提交分析失败")
        console.log(err)
      })
  }

  const justSubmit = useCallback(() => {
    setCurrentRoi((r) => (r ? { ...r, EditState: "updated" } : r))

    setCurrentMaskState("updated")
  }, [])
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
    submitCallback()

    // console.log("ananylsis id", analysisId)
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
          analysisApiClient
            .analysisFullButIgnoreMaskForRoi(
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
                  analysisId,
                  scanId: currentScanId,
                  scanType: currentScanType,
                },
              },
            )
            .catch((err) => {
              message.destroy("analysis")
              message.error("提交分析失败")
              console.log(err)
            })

          // analysisFull(analysisId, false)
          //   .then(() => {})
          //   .catch((err) => {
          //     message.destroy("analysis")
          //     message.error("提交分析失败")
          //     console.log(err)
          //   })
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
      .with(["LateralSpine", { EditState: "changed" }, P._], () => {
        submitParam()
      })
      .with(["LateralSpine", P._, { EditState: "changed" }], () => {
        justSubmit()
      })
      .with(["FullBody", P._, { EditState: "changed" }], () => {
        submitParam()
      })
      .with(
        // mask changed, will regenerate ROI, any changes to ROI will be cleared
        [P._, P._, { EditState: "changed" }],
        () => {
          analysisFull(analysisId, true)
            .then(() => {})
            .catch((err) => {
              message.destroy("analysis")
              message.error("提交分析失败")
              console.log(err)
            })
        },
      )
      .otherwise(() => {})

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
        // console.log("ddd", v)
        return AO.make(
          analysisApiClient.saveAnalysisResult(v, {
            params: {
              analysisId: v.AnalysisResult?.AnalysisId,
              scanId: scanId,
              operatorId: analysisOperatorId, // todo: get operator id
            },
          }),
        )
      }),
      O.getWithDefault(
        pipe(
          () => console.warn("无结果"),
          () => AO.make(Promise.resolve("无分析结果")),
        ),
      ),
    )
    return p
  }

  const finishedDisabled = useMemo(() => {
    return mouseEmpowerment === "default" || !mouseEmpowerment
  }, [mouseEmpowerment])

  const saveAnalysis = async () => {
    if (S.isEmpty(analysisOperatorId)) return message.info("请选择分析医师")
    const lx = pipe(
      stepList,
      A.map((v) => from(saveScanAnalysisResult(v.id))),
      (v) => concat(v).pipe(concatAll()),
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
            debugger
            setAllRoi((prev) =>
              pipe(
                prev,
                D.set(currentScanId, {
                  ImageRoi: pipe(
                    prev,
                    D.get(currentScanId),
                    O.fromNullable,
                    O.map((v) => v.ImageRoi),
                    O.getWithDefault({}),
                  ),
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
    const analysisResult = pipe(allScanAysResult, D.get(currentScanId))
    if (
      analysisResult &&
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
          // console.log("first saved")
        })
        .catch((err) => console.log("first saved error" + err.msg))
    }
  }, [
    allRoi[currentScanId],
    currentScanIsAnalysed,
    currentScanId,
    analysisOperatorId,
    allScanAysResult,
  ])

  const cancelTitle = useMemo(() => {
    return match([
      allMask[currentScanId]?.EditState,
      allRoi[currentScanId]?.EditState,
      currentAysState?.Kind,
    ])
      .with(
        ["changed", P._, P._],
        [P._, "changed", P._],
        () => "未点击完成，是否结束分析？",
      )
      .with(
        [P._, P._, "full-ays-busy"],
        [P._, P._, "params-ays-busy"],
        () => "正在分析中，是否结束分析？",
      )
      .otherwise(() => "是否保存结果？")
  }, [
    allMask[currentScanId]?.EditState,
    allRoi[currentScanId]?.EditState,
    currentScanId,
    currentAysState?.Kind,
  ])

  const onCancel = () => {
    match([allMask[currentScanId]?.EditState, currentAysState?.Kind])
      .with(
        ["changed", P._],
        [P._, "full-ays-busy"],
        [P._, "params-ays-busy"],
        () => {
          setLocation("/patient-list")
        },
      )
      .otherwise(() => {
        saveAnalysis().then(() => {
          setLocation("/patient-list")
        })
      })
  }

  useEffect(() => {
    if (!isToReport) return
    if (!condition) return setLocation("/report/" + studyId)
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
      // 未点击完成提示是否去打印报告，是否，是-打印上一次
      // .with([P._, "changed", P._], [P._, P._, "changed"], () => {
      //   submit()
      // })
      // .with([P._, "updated", P._], [P._, P._, "updated"], () => {
      //   saveAnalysis()
      // })
      .with([P._, "saved", P._], [P._, P._, "saved"], () => {
        setIsToReport(false)
        setTimeout(() => setLocation("/report/" + studyId), 1500)
      })
      .otherwise(() => {
        saveAnalysis()
          .then(() => {
            setSelectedPatientIds((prev) =>
              pipe(prev, D.set("isAnalysed", true)),
            )
            setIsToReport(false)
            setLocation("/report/" + studyId)
          })
          .catch((err) => console.log(err))
      })
  }, [currentAysState?.Kind, currentMask, currentRoi, isToReport])

  useEffect(() => {
    match([currentMask?.EditState, currentRoi?.EditState])
      .with([P._, "changed"], ["changed", P._], () => {
        setCondition(false)
      })
      .otherwise(() => {
        setCondition(true)
      })
  }, [currentMask, currentRoi, isToReport])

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

  const getStatus = async () => {
    console.log("analysis status (roi): ", currentScanId)
    return await analysisApiClient.getStatus({
      responseType: "arraybuffer",
      params: { scanId: currentScanId },
    })
  }

  useEffect(() => {
    if (mouseEmpowerment === "default") return setDrawRoi(false)
    setDrawRoi(true)
  }, [mouseEmpowerment])

  return (
    <div className={csn(style.main, "flex a-center")}>
      <div className={csn(style.left)}>
        <div className={showMask ? style.mask : "hidden"}></div>
        <div className={csn(style.top, "flex a-center")}>
          {viewType === "AdvancedSetting" ? (
            <AdvancedSetting setViewType={setViewType} />
          ) : (
            <ImageSetting
              mouseEmpowerment={mouseEmpowerment}
              setMouseEmpowerment={setMouseEmpowerment}
              viewStateHistory={viewStateHistory}
              boneStateHistory={boneStateHistory}
              interestStateHistory={interestStateHistory}
              setViewType={setViewType}
            />
          )}
          <BonesSetting
            setMouseEmpowerment={setMouseEmpowerment}
            brushSize={brushSize}
            setBrushSize={setBrushSize}
            mouseEmpowerment={mouseEmpowerment}
            viewStateHistory={viewStateHistory}
            boneStateHistory={boneStateHistory}
            interestStateHistory={interestStateHistory}
          />
          <InterestSetting
            mouseEmpowerment={mouseEmpowerment}
            setMouseEmpowerment={setMouseEmpowerment}
            viewStateHistory={viewStateHistory}
            boneStateHistory={boneStateHistory}
            interestStateHistory={interestStateHistory}
          />
        </div>
        <div className={csn(style.bottom, "flex a-center j-center")}>
          <Button
            className={style.btn}
            disabled={mouseEmpowerment === "default"}
            onClick={(e) => {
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
              setUndoRedoState((x) => ({
                state: "redo",
                version: x.version + 1,
              }))
              viewStateHistory?.go(-(viewStateHistory.backLength - 1))
              boneStateHistory?.go(-(boneStateHistory.backLength - 1))
              interestStateHistory?.go(-(interestStateHistory.backLength - 1))
              getStatus().then((res) => {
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
                              EditState: currentRoi?.EditState,
                            }),
                          ),
                        )
                      result.ImageMask &&
                        setAllMask((prev) =>
                          pipe(
                            prev,
                            D.set(currentScanId, {
                              ImageMask: result.ImageMask,
                              EditState: currentMask?.EditState,
                            }),
                          ),
                        )

                      // set 正位脊柱排除的区域值
                      if (
                        result.AnalysisResult?.Kind ===
                        "orthostatic-spine-result"
                      ) {
                        setIgnoredSpines(
                          result.AnalysisResult.IgnoredSpines ?? [],
                        )
                      }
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
              activateStatusHandler((v) => submit()).catch(console.error)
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
          onClick={() => {
            setTimeout(() => {
              message.success("检查通过")
            }, 500)
          }}
          disabled={saveDisabled}
        >
          <SearchOutlined className={style.icon} />
          CheckScan
        </Button>
        <Button
          className={style.btn}
          onClick={saveAnalysis}
          disabled={saveDisabled}
        >
          <SaveIcon />
          保存结果
        </Button>
        <Popconfirm
          title={"未点击完成，是否去打印报告？"}
          open={openReport}
          onConfirm={() => {
            setIsToReport(true)
            setOpenReport(false)
          }}
          onCancel={() => {
            setOpenReport(false)
          }}
          onOpenChange={(newOpen) => {
            if (!newOpen) {
              setOpenReport(newOpen)
              return
            }
            if (condition) {
              setIsToReport(true)
            } else {
              setOpenReport(newOpen)
            }
          }}
          okText="是"
          cancelText="否"
        >
          <Button
            type="primary"
            className={csn(style.btn, style.primary)}
            disabled={match(currentAysState?.Kind)
              .with("full-ays-busy", "params-ays-busy", () => true)
              .otherwise(() => false)}
          >
            <ReportIcon />
            打印报告
          </Button>
        </Popconfirm>
        <Popconfirm
          title={cancelTitle}
          onConfirm={onCancel}
          onCancel={() => setLocation("/patient-list")}
          okText="是"
          cancelText="否"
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
  viewStateHistory,
  boneStateHistory,
  interestStateHistory,
  setViewType,
}: {
  mouseEmpowerment: MouseEmpowerment
  setMouseEmpowerment: (u: (a: MouseEmpowerment) => MouseEmpowerment) => void
  viewStateHistory?: HistoryTravel<StateHistory>
  boneStateHistory?: HistoryTravel<StateHistory>
  interestStateHistory?: HistoryTravel<StateHistory>
  setViewType: (u: "ImageSetting" | "AdvancedSetting") => void
}) => {
  const currentRoi = useAtomValue(CurrentRoiAtom)
  const currentMask = useAtomValue(CurrentMaskAtom)

  const disabled =
    currentRoi?.EditState === "changed" || currentMask?.EditState === "changed"

  const setIsDrawRoi = useSetAtom(IsDrawRoiAtom)

  useEffect(() => {
    if (viewStateHistory?.value?.mouseEmpowerment) {
      setMouseEmpowerment((_) => viewStateHistory?.value?.mouseEmpowerment!)
    }
  }, [viewStateHistory?.value?.mouseEmpowerment])

  const [isModalOpen, setIsModalOpen] = useState(false)

  return (
    <div
      className={csn(
        style.image,
        style.topItem,
        "flex column a-center j-between",
      )}
    >
      <div className={disabled ? style.imageMask : "hidden"}></div>
      <div className={style.theme}>图像查看调整</div>
      <div className={csn(style.btns, "flex a-center")}>
        <Button
          className={csn(
            style.btn,
            mouseEmpowerment === "pointer" ? style.active : "",
          )}
          onClick={(e) => {
            boneStateHistory?.reset()
            interestStateHistory?.reset()
            viewStateHistory?.setValue({
              ...viewStateHistory?.value,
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
            mouseEmpowerment === "scale" ? style.active : "",
          )}
          onClick={(e) => {
            boneStateHistory?.reset()
            interestStateHistory?.reset()
            viewStateHistory?.setValue({
              ...viewStateHistory?.value,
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
            mouseEmpowerment === "move" ? style.active : "",
          )}
          onClick={(e) => {
            boneStateHistory?.reset()
            interestStateHistory?.reset()
            viewStateHistory?.setValue({
              ...viewStateHistory?.value,
              mouseEmpowerment: "move",
            })
            setMouseEmpowerment((_) => "move")
          }}
        >
          <MoveIcon />
        </Button>
      </div>
      <div></div>
      <Button
        className={style.settings}
        onClick={() => {
          setViewType("AdvancedSetting")
          setMouseEmpowerment((a) => "advanced")
        }}
      >
        高级设置
      </Button>
    </div>
  )
}

const BonesSetting = ({
  setMouseEmpowerment,
  setBrushSize,
  brushSize,
  mouseEmpowerment,
  viewStateHistory,
  boneStateHistory,
  interestStateHistory,
}: {
  setMouseEmpowerment: (u: (a: MouseEmpowerment) => MouseEmpowerment) => void
  setBrushSize: (u: (a: number) => number) => void
  brushSize: number
  mouseEmpowerment: MouseEmpowerment
  viewStateHistory?: HistoryTravel<StateHistory>
  boneStateHistory?: HistoryTravel<StateHistory>
  interestStateHistory?: HistoryTravel<StateHistory>
}) => {
  const currentRoi = useAtomValue(CurrentRoiAtom)

  const disabled = currentRoi?.EditState === "changed"

  useEffect(() => {
    if (boneStateHistory?.value?.mouseEmpowerment) {
      setMouseEmpowerment((_) => boneStateHistory?.value?.mouseEmpowerment!)
    }
  }, [boneStateHistory?.value?.mouseEmpowerment])
  return (
    <div
      className={csn(
        style.bones,
        style.topItem,
        "flex column a-center j-between",
      )}
    >
      <div className={disabled ? style.boneMask : "hidden"}></div>
      <div className={style.theme}>骨骼区域调整</div>
      <div className={csn(style.btns, "flex a-center")}>
        <Button
          className={csn(
            style.btn,
            style.outline,
            isMouseOnBrush(mouseEmpowerment) && style.active,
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
              viewStateHistory?.reset()
              interestStateHistory?.reset()
              boneStateHistory?.setValue({
                ...boneStateHistory?.value,
                mouseEmpowerment: e.target.value,
              })
              setMouseEmpowerment((x) => e.target.value)
            }}
            value={mouseEmpowerment}
            options={Object.keys(mouseEmpowermentOnBrushMap).map((k) => ({
              label: k,
              value: mouseEmpowermentOnBrushMap[k]!.type,
              disabled:
                mouseEmpowermentOnBrushMap[k]!.type !== "others" &&
                (currentRoi
                  ? currentRoi.ImageRoi.Kind === "full-body-roi"
                  : false), // 全身扫描时，只能使用异物的笔刷
            }))}
          />
        </div>
        <div className={style.brushItem}>
          <div className={style.title}>笔刷大小</div>
          <Slider
            className={style.slider}
            marks={{ 1: "小", 25: "中", 50: "大" }}
            min={1}
            max={50}
            step={1}
            value={brushSize}
            onChange={(x) => {
              setBrushSize((_) => x)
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
  viewStateHistory,
  boneStateHistory,
  interestStateHistory,
}: {
  mouseEmpowerment: MouseEmpowerment
  setMouseEmpowerment: (u: (a: MouseEmpowerment) => MouseEmpowerment) => void
  viewStateHistory?: HistoryTravel<StateHistory>
  boneStateHistory?: HistoryTravel<StateHistory>
  interestStateHistory?: HistoryTravel<StateHistory>
}) => {
  const [currZone, setCurrZone] = useAtom(CurrentZone)
  const [allRoi, setAllRoi] = useAtom(RoiAtom)
  const [currentRoi, setCurrentRoi] = useAtom(CurrentRoiAtom)
  const excludeRef = useRef<{ handleOpen: () => void }>(null)
  const currentMask = useAtomValue(CurrentMaskAtom)
  const disabled = currentMask?.EditState === "changed"
  const [selectedStudyScanId, setSelectedStudyScanId] = useAtom(
    HistorySelectedStudyScanIdAtom,
  ) //选中历史studyId中选中类型的scanId

  const historyImageRoi = useMemo(
    () =>
      pipe(
        allRoi,
        D.get(selectedStudyScanId),
        O.map((v) => v.ImageRoi),
        O.toNullable,
      ),
    [allRoi, selectedStudyScanId],
  )
  useEffect(() => {
    if (interestStateHistory?.value?.mouseEmpowerment) {
      setMouseEmpowerment((_) => interestStateHistory?.value?.mouseEmpowerment!)
    }
  }, [interestStateHistory?.value?.mouseEmpowerment])

  return (
    <div
      className={csn(
        style.interest,
        style.topItem,
        "flex a-center column j-between",
      )}
    >
      <div className={disabled ? style.interestMask : "hidden"}></div>
      <div className={style.theme}>感兴趣区调整</div>
      <div className={csn(style.btns, "flex a-center wrap j-around")}>
        <Button
          className={csn(
            style.btn,
            mouseEmpowerment === "update" ? style.active : "",
          )}
          onClick={(e) => {
            viewStateHistory?.reset()
            boneStateHistory?.reset()
            setCurrZone("")
            interestStateHistory?.setValue({
              ...interestStateHistory?.value,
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
          "water-model-roi",
        ].includes(currentRoi?.ImageRoi.Kind ?? "") && (
          <Button
            className={csn(
              style.btn,
              mouseEmpowerment === "rotate" ? style.active : "",
            )}
            onClick={(e) => {
              viewStateHistory?.reset()
              boneStateHistory?.reset()
              setCurrZone("")
              interestStateHistory?.setValue({
                ...interestStateHistory?.value,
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
                viewStateHistory?.reset()
                boneStateHistory?.reset()

                excludeRef.current?.handleOpen()
                setCurrZone("")
                interestStateHistory?.setValue({
                  ...interestStateHistory?.value,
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

        {currentRoi?.ImageRoi.Kind === "orthopedic-hip-roi" && (
          <>
            <Button
              className={csn(
                style.btn,
                mouseEmpowerment === "moveAll" ? style.active : "",
              )}
              onClick={(e) => {
                viewStateHistory?.reset()
                boneStateHistory?.reset()
                interestStateHistory?.setValue({
                  ...interestStateHistory?.value,
                  mouseEmpowerment: "moveAll",
                })
                setCurrZone("")
                setMouseEmpowerment((x) => "moveAll")
              }}
            >
              <RoiMoveAllIcon />
            </Button>
          </>
        )}
      </div>
      <Button
        className={csn(
          style.roi,
          mouseEmpowerment === "copy" ? style.active : "",
        )}
        disabled={!historyImageRoi}
        onClick={(e) => {
          viewStateHistory?.reset()
          boneStateHistory?.reset()

          setMouseEmpowerment((x) => "copy")
          setCurrentRoi((r) => {
            if (!r) return r

            interestStateHistory?.setValue({
              ...interestStateHistory?.value,
              mouseEmpowerment: "copy",
              roiTools: historyImageRoi as ImageRoi,
            })

            if (historyImageRoi) {
              return {
                ...r,
                ImageRoi: historyImageRoi,
                EditState: "changed",
              }
            } else {
              return r
            }
          })
        }}
      >
        复制随访ROI
      </Button>
    </div>
  )
}

const AdvancedSetting = ({
  setViewType,
}: {
  setViewType: (u: "ImageSetting" | "AdvancedSetting") => void
}) => {
  const [showBoneEdge, setShowBoneEdge] = useAtom(showBoneEdgeAtom)
  const [currentTileWindow, setCurrentTileWindow] = useAtom(
    currentTileWindowAtom,
  )
  const [currentViewColor, setCurrentViewColor] = useAtom(currentViewColorAtom)
  const currentRoi = useAtomValue(CurrentRoiAtom)
  const currentMask = useAtomValue(CurrentMaskAtom)
  const disabled =
    currentRoi?.EditState === "changed" || currentMask?.EditState === "changed"
  return (
    <div className={style.advanced}>
      <div className={disabled ? style.advancedMask : "hidden"}></div>
      <div className={style.title}>高级设置</div>
      <div className={style.boneOutline}>
        <span>骨轮廓显示</span>
        <Switch
          className={style.switch}
          size="small"
          value={showBoneEdge}
          onChange={(e) => {
            setShowBoneEdge(e)
          }}
        ></Switch>
        <span>图像类型</span>
        <span className={style.boneImage}>骨密度图像</span>
      </div>
      {/*透明度*/}
      {/*<Slider*/}
      {/*  value={currentViewColor.opacity}*/}
      {/*  max={1}*/}
      {/*  min={0}*/}
      {/*  step={0.01}*/}
      {/*  onChange={(e) => {*/}
      {/*    setCurrentViewColor((c) => ({ ...c, opacity: e }))*/}
      {/*  }}*/}
      {/*></Slider>*/}
      <div className={style.brightness}>
        <span>亮度</span>
        <span className={style.advancedLimit}>0</span>
        <Slider
          className={style.advancedSlider}
          value={(currentViewColor.brightness + 1) * 50}
          max={100}
          min={0}
          step={1}
          onChange={(e) => {
            setCurrentViewColor((c) => ({ ...c, brightness: e / 50 - 1 }))
          }}
        />
        <span className={style.advancedLimit}>100</span>
        <span>窗宽</span>
        <InputNumber
          className={style.advancedInput}
          controls={false}
          value={currentTileWindow.max - currentTileWindow.min}
          onChange={(e) => {
            const v = e as number
            setCurrentTileWindow((w) => ({
              min: (w.max + w.min - v) * 0.5,
              max: (w.max + w.min + v) * 0.5,
            }))
          }}
        />
      </div>
      <div className={style.brightness}>
        <span>对比度</span>
        <span className={style.advancedLimit}>0</span>
        <Slider
          className={style.advancedSlider}
          value={currentViewColor.contrast * 50}
          max={100}
          min={0}
          step={1}
          onChange={(e) => {
            setCurrentViewColor((c) => ({ ...c, contrast: e / 50 }))
          }}
        />
        <span className={style.advancedLimit}>100</span>
        <span>窗位</span>
        <InputNumber
          className={style.advancedInput}
          controls={false}
          value={(currentTileWindow.max + currentTileWindow.min) * 0.5}
          onChange={(e) => {
            const v = e as number
            setCurrentTileWindow((w) => ({
              min: v - (w.max - w.min) * 0.5,
              max: v + (w.max - w.min) * 0.5,
            }))
          }}
        ></InputNumber>
      </div>
      <button
        className={style.back}
        onClick={() => {
          setViewType("ImageSetting")
        }}
      >
        返回
      </button>
    </div>
  )
}
