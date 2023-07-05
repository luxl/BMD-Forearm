import { IsDrawRoiAtom } from "@atoms/analysis/analysis-atom"
import style from "@styles/features/analysis/current-image.module.scss"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { FC, useState } from "react"

export const CurrentAnalysis: FC<{}> = () => {
  const [currentType, setCurrentType] = useState("bone-density-analysis")
  const isDrawRoi = useAtomValue(IsDrawRoiAtom)

  return <div className={style.main}>
    <div className={csn(style.theme, "flex a-center")}>
      {list.filter(v => v.isDrawRoi === isDrawRoi).map((v, i) => {
        return <div className={csn(style.title, v.type === currentType ? style.active : "")}
          key={i} onClick={() => setCurrentType(v.type)}>{v.label}</div>
      })}
    </div>
    <div className={style.image}>图像</div>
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