import style from "@styles/features/control/qa-report.module.scss"
import csn from "classnames"
import { FC, useEffect, useRef, useState } from "react"
import { useReactToPrint } from "react-to-print"
import { TrendChart, TrendItemBase, TrendItemData } from "./TrendChart"
import { O, pipe } from "@mobily/ts-belt"
import { qaApiClient } from "@api/qa-api"
import { QaTrendDataArray } from "@schema/control/qa-schema"

const bmdScaleDelta = 0.35

const bmdLowBase: TrendItemBase = {
  name: "低",
  base: 0.5,
  maxDelta: 0.05,
  idealDelta: 0.04,
  scaleDelta: bmdScaleDelta,
}

const bmdMidBase: TrendItemBase = {
  name: "中",
  base: 1,
  maxDelta: 0.05,
  idealDelta: 0.04,
  scaleDelta: bmdScaleDelta,
}

const bmdHighBase: TrendItemBase = {
  name: "高",
  base: 1.5,
  maxDelta: 0.05,
  idealDelta: 0.04,
  scaleDelta: bmdScaleDelta,
}

const tisScaleDelta = 5
const tisLowBase: TrendItemBase = {
  name: "肌肉",
  base: 8,
  maxDelta: 5,
  idealDelta: 4,
  scaleDelta: tisScaleDelta,
}

const tisMidBase: TrendItemBase = {
  name: "正常",
  base: 37,
  maxDelta: 5,
  idealDelta: 4,
  scaleDelta: tisScaleDelta,
}

const tisHighBase: TrendItemBase = {
  name: "脂肪",
  base: 61,
  maxDelta: 5,
  idealDelta: 4,
  scaleDelta: tisScaleDelta,
}
export const QaReport: FC<{
  setElement: React.Dispatch<React.SetStateAction<HTMLDivElement | null>>
}> = ({ setElement }) => {
  const [list, setList] = useState(phantomInformation)
  const pdfRef = useRef<HTMLDivElement | null>(null)
  const [qaTrends, setQaTrends] = useState<QaTrendDataArray>()

  useEffect(() => {
    if (pdfRef) setElement(pdfRef.current)
  }, [pdfRef])

  useEffect(() => {
    qaApiClient
      .getQaTrendData()
      .then((v) => setQaTrends(v))
      .catch(console.log)
  }, [])

  const bmdTrend = pipe(
    O.fromNullable(qaTrends),
    O.map((v) =>
      v.trend.flatMap((vv) => [
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.BoneDensity.Low.BMD,
        },
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.BoneDensity.Median.BMD - bmdScaleDelta,
        },
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.BoneDensity.High.BMD - bmdScaleDelta * 2,
        },
      ]),
    ),
    O.getWithDefault([] as TrendItemData[]),
  )

  const tissueTrend = pipe(
    O.fromNullable(qaTrends),
    O.map((v) =>
      v.trend.flatMap((vv) => [
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.TissuePercentage.Muscle,
        },
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.TissuePercentage.Tissue,
        },
        {
          date: vv.qaDate.startOf("day"),
          value: vv.qaResult.TissuePercentage.Fat,
        },
      ]),
    ),
    O.getWithDefault([] as TrendItemData[]),
  )

  return (
    <div className={style.main} ref={pdfRef}>
      <div className={style.hospital}>xx 医院</div>
      <div className={style.report}>每日QA报告</div>
      <div className={style.content}>
        <div className={csn(style.group, style.groupLine)}>
          <div className={style.theme}>体模信息：</div>
          <div className={csn(style.list, "flex a-center wrap")}>
            {list.map((v, k) => {
              return (
                <div className={csn(style.item, "flex a-center")} key={k}>
                  <div className={style.label}>{v.label}：</div>
                  <div className={style.desc}>{v.desc}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div className={csn(style.group, style.center)}>
          <div className={style.theme}>检测结果：</div>
          <div className={style.chart}>
            <TrendChart
              low={bmdLowBase}
              middle={bmdMidBase}
              high={bmdHighBase}
              trendData={bmdTrend}
            />
          </div>
          <div className={style.chart}>
            <TrendChart
              low={tisLowBase}
              middle={tisMidBase}
              high={tisHighBase}
              trendData={tissueTrend}
            />
          </div>
        </div>
        <div className={style.group}>
          <div className={style.notes}>备注：</div>
        </div>
      </div>
    </div>
  )
}
const phantomInformation: {
  label: string
  desc: string
}[] = [
  {
    label: "名称",
    desc: "QA校准块",
  },
  {
    label: "骨密度值高",
    desc: "XX",
  },
  {
    label: "骨密度值高",
    desc: "XX",
  },
  {
    label: "骨密度值高",
    desc: "XX",
  },
  {
    label: "检查日期",
    desc: "2024-01-05",
  },
  {
    label: "操作员",
    desc: "张三",
  },
]
