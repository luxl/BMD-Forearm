import { patientApiClient } from "@api/patient-api"
import { studyApiClient } from "@api/study-api"
import {
  CurrentAnalysisScanTypeAtom,
  IsDrawRoiAtom,
  SettingFunctionAtom,
} from "@atoms/analysis/analysis-atom"
import { CurrentStudyInfoAtom } from "@atoms/report/report-atom"
import style from "@styles/features/analysis/current-image.module.scss"
import { Empty } from "antd"
import csn from "classnames"
import { useAtom, useAtomValue, useSetAtom } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
import { P, match } from "ts-pattern"
import { AHA } from "./aha"
import { BoneDensityAnalysis } from "./bone-density-analysis"
import { CompositionRatio } from "./composition-ratio"
import { EnhancedAnalysis } from "./enhanced-analysis"
import { EnhancedInformation } from "./enhanced-information"
import { FollowUpComparison } from "./follow-up-comparison"
import { FractureRisk } from "./fracture-risk"
import { HistoryImages } from "./history-images"
import { WaterModel } from "./water-model"

export const CurrentAnalysis: FC<{
  studyId: string
  protocolId: string
  patientId: string
}> = ({ studyId, protocolId, patientId }) => {
  const [currentType, setCurrentType] = useState<Type>("bone-density-analysis")
  const isDrawRoi = useAtomValue(IsDrawRoiAtom)
  const [currentScanType, setCurrentScanType] = useAtom(
    CurrentAnalysisScanTypeAtom,
  )
  const settingFunction = useAtomValue(SettingFunctionAtom)
  const setCurrentStudyInfo = useSetAtom(CurrentStudyInfoAtom)

  const list: {
    label: string
    type: Type
    isDrawRoi: boolean
    isShow: boolean
  }[] = useMemo(
    () => [
      {
        label: "骨密度分析",
        type: "bone-density-analysis",
        isDrawRoi: false,
        isShow: true,
      },
      {
        label: "随访对比",
        type: "follow-up-comparison",
        isDrawRoi: false,
        isShow: match(currentScanType)
          .with("WaterModel", () => false)
          .otherwise(() => true),
      },
      {
        label: "骨折风险",
        type: "fracture-risk",
        isDrawRoi: false,
        isShow: match(currentScanType)
          .with("LeftFemur", "RightFemur", () => true)
          .otherwise(() => false),
      },
      {
        label: "成份",
        type: "composition",
        isDrawRoi: false,
        isShow: match(currentScanType)
          .with(
            // "LeftFemur",
            // "RightFemur",
            // "OrthostaticSpine",
            "FullBody",
            () => true,
          )
          .otherwise(() => false),
      },
      {
        label: "AHA",
        type: "AHA",
        isDrawRoi: false,
        isShow: match([
          currentScanType,
          settingFunction?.analyzeSetting?.ahaResult,
        ])
          .with(["LeftFemur", true], ["RightFemur", true], () => true)
          .otherwise(() => false),
      },
      {
        label: "历史影像",
        type: "history-images",
        isDrawRoi: true,
        isShow: true,
      },
      {
        label: "增强信息",
        type: "enhanced-information",
        isDrawRoi: false,
        isShow: match([
          currentScanType,
          settingFunction?.analyzeSetting?.orthopedicHipEnhancementAnalysis,
        ])
          .with(
            [P.union("LeftOrthopedicHip", "RightOrthopedicHip"), true],
            () => true,
          )
          .otherwise(() => false),
      },
      {
        label: "增强分析",
        type: "enhanced-analysis",
        isDrawRoi: false,
        isShow: match([currentScanType])
          .with([P.union("FullBody")], () => true)
          .otherwise(() => false),
      },
      {
        label: "椎骨高度",
        type: "water-model",
        isDrawRoi: false,
        isShow: match([currentScanType])
          .with([P.union("WaterModel")], () => true)
          .otherwise(() => false),
      },
    ],
    [currentScanType],
  )

  useEffect(() => {
    match(isDrawRoi)
      .with(true, () => setCurrentType("history-images"))
      .otherwise(() => setCurrentType("bone-density-analysis"))
  }, [isDrawRoi])

  useEffect(() => {
    let curr = list.filter((s) => s.type === currentType)
    if (curr[0] && curr[0].isShow === false) {
      setCurrentType("bone-density-analysis")
    }
  }, [currentScanType])

  useEffect(() => {
    const getStudyItem = async () => {
      return await studyApiClient.getStudyItem({ params: { id: studyId } })
    }
    getStudyItem()
      .then(async (data) => {
        setCurrentStudyInfo(data)
      })
      .catch((err) => console.log(err.message))
  }, [studyId])

  return (
    <div className={style.main}>
      <div className={csn(style.theme, "flex a-center")}>
        {list
          .filter((v) => v.isDrawRoi === isDrawRoi)
          .map((v, i) => {
            return (
              <div
                className={csn(
                  style.title,
                  v.type === currentType ? style.active : "",
                  v.isShow ? "" : "hidden",
                )}
                key={i}
                onClick={() => setCurrentType(v.type)}
              >
                {v.label}
              </div>
            )
          })}
      </div>
      <div
        className={style.image}
        style={match(currentType)
          .with("history-images", () => ({ margin: 0 }))
          .with("enhanced-analysis", () => ({
            margin: 0,
            height: "calc(100% - 5.6rem)",
          }))
          .otherwise(() => ({}))}
      >
        {match(currentType)
          .with("bone-density-analysis", () => <BoneDensityAnalysis />) //骨密度分析
          .with("follow-up-comparison", () => (
            <FollowUpComparison patientId={patientId} />
          )) //随访对比
          .with("fracture-risk", () => <FractureRisk studyId={studyId} />) //骨折风险
          .with("composition", () => <CompositionRatio />) //成分
          .with("AHA", () => <AHA />) //aha
          .with("history-images", () => <HistoryImages studyId={studyId} />) //历史图像
          .with("enhanced-information", () => <EnhancedInformation />) //增强信息
          .with("enhanced-analysis", () => <EnhancedAnalysis />) //增强分析
          .with("water-model", () => <WaterModel />) //脊柱水膜测试
          .otherwise(() => (
            <div className={style.empty}>
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            </div>
          ))}
      </div>
    </div>
  )
}
export type Type =
  | "bone-density-analysis"
  | "follow-up-comparison"
  | "fracture-risk"
  | "composition"
  | "AHA"
  | "history-images"
  | "enhanced-information"
  | "enhanced-analysis"
  | "water-model"
