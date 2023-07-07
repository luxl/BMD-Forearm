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
import { GrowthTrends } from "./growth-trends"
import { HistoryImages } from "./history-images"

export const CurrentAnalysis: FC<{ studyId: string, protocolId: string }> = ({ studyId, protocolId }) => {
  const [currentType, setCurrentType] = useState<string>("bone-density-analysis")
  const isDrawRoi = useAtomValue(IsDrawRoiAtom)

  useEffect(() => {
    match(isDrawRoi)
      .with(true, () => setCurrentType("history-images"))
      .otherwise(() => setCurrentType("bone-density-analysis"))
  }, [isDrawRoi])

  return <div className={style.main}>
    <div className={csn(style.theme, "flex a-center")}>
      {list.filter(v => v.isDrawRoi === isDrawRoi).map((v, i) => {
        return <div className={csn(style.title, v.type === currentType ? style.active : "")}
          key={i} onClick={() => setCurrentType(v.type)}>{v.label}</div>
      })}
    </div>
    <div className={style.image} style={currentType === "history-images" ? { margin: 0 } : {}}>
      {match(currentType)
        .with("bone-density-analysis", () => <BoneDensityAnalysis />)
        .with("follow-up-comparison", () => <FollowUpComparison />)
        .with("compositionRatio-ratio", () => <CompositionRatio />)
        .with("growth-trends", () => <GrowthTrends />)
        .with("history-images", () => <HistoryImages studyId={studyId} />)
        .with("composition-distribution", () => <CompositionDistribution />)
        .otherwise(() => <div className={style.empty}>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
        </div>)}
    </div>
  </div>
}
const list: {
  label: string,
  type: string,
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
      label: "成分比例",
      type: "compositionRatio-ratio",
      isDrawRoi: false,
    },
    {
      label: "成长趋势",
      type: "growth-trends",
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