import { IsDrawRoiAtom } from "@atoms/analysis/analysis-atom"
import style from "@styles/features/analysis/current-image.module.scss"
import { Empty } from "antd"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { FC, useState, useEffect } from "react"
import { match } from "ts-pattern"
import { BoneDensityAnalysis } from "./bone-density-analysis"
import { CompositionDistribution } from "./composition-distribution"
import { CompositionRatio } from "./composition-ratio"
import { FollowUpComparison } from "./follow-up-comparison"
import { AHA } from "./aha"
import { HistoryImages } from "./history-images"
import { FractureRisk } from "./fracture-risk"

export const CurrentAnalysis: FC<{ studyId: string; protocolId: string }> = ({
  studyId,
  protocolId,
}) => {
  const [currentType, setCurrentType] = useState<Type>("bone-density-analysis")
  const isDrawRoi = useAtomValue(IsDrawRoiAtom)

  useEffect(() => {
    match(isDrawRoi)
      .with(true, () => setCurrentType("history-images"))
      .otherwise(() => setCurrentType("bone-density-analysis"))
  }, [isDrawRoi])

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
        style={currentType === "history-images" ? { margin: 0 } : {}}
      >
        {match(currentType)
          .with("bone-density-analysis", () => <BoneDensityAnalysis />)
          .with("follow-up-comparison", () => <FollowUpComparison />)
          .with("fracture-risk", () => <FractureRisk />)
          .with("composition", () => <CompositionRatio />)
          .with("AHA", () => <AHA />)
          .with("history-images", () => <HistoryImages studyId={studyId} />)
          .with("composition-distribution", () => <CompositionDistribution />)
          .otherwise(() => (
            <div className={style.empty}>
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            </div>
          ))}
      </div>
    </div>
  )
}
type Type =
  | "bone-density-analysis"
  | "follow-up-comparison"
  | "fracture-risk"
  | "composition"
  | "AHA"
  | "history-images"
  | "composition-distribution"
const list: {
  label: string
  type: Type
  isDrawRoi: boolean
}[] = [
  {
    label: "骨密度分析",
    type: "bone-density-analysis",
    isDrawRoi: false,
  },
  {
    label: "随访对比",
    type: "follow-up-comparison",
    isDrawRoi: false,
  },
  {
    label: "骨折风险",
    type: "fracture-risk",
    isDrawRoi: false,
  },
  {
    label: "成分",
    type: "composition",
    isDrawRoi: false,
  },
  {
    label: "AHA",
    type: "AHA",
    isDrawRoi: false,
  },
  {
    label: "历史影像",
    type: "history-images",
    isDrawRoi: true,
  },
  {
    label: "成分分布",
    type: "composition-distribution",
    isDrawRoi: true,
  },
]
