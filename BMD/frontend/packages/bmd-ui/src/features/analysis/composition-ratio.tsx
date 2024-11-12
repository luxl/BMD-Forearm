import { FollowCharts } from "@features/echarts/follow-charts"
import style from "@styles/features/analysis/composition-ratio.module.scss"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import { FC, useEffect, useMemo, useState } from "react"
import { BMI } from "./bmi"
import { useAtomValue } from "jotai"
import {
  CurrentAnalysisScanIdAtom,
  AnalysisResultAtom,
} from "@atoms/analysis/analysis-atom"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import { match } from "ts-pattern"
import { AnalysisResult } from "@schema/analysis/analysis-result-schema"
import { BMDAnalysisDataType } from "./bone-density-analysis"

type Composition = {
  Area: string
  Limb: number
  Leg: number
  Trunk: number
  Android: number
  Gynoid: number
  WB: number
}

type DataType = Composition & {
  key: React.Key
}
// 成分
export const CompositionRatio: FC<{}> = () => {
  const [arm, setArm] = useState(0)
  const result = useAtomValue(AnalysisResultAtom)
  const [data, setData] = useState<DataType[]>([])
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)

  useEffect(() => {
    const r = pipe(
      result,
      D.get(currentScanId),
      O.flatMap((ss) => {
        return match<AnalysisResult, DataType[]>(ss)
          .with({ Kind: "full-body-result" }, (v) => {
            if (v.Infor.BodyMassIndex) {
              setArm(v.Infor.BodyMassIndex)
            }
            const list: DataType[] = []
            Array(
              "TissuePerFat",
              "Weight",
              "AreaPerFat",
              "Tissue",
              "Fat",
              "Lean",
              "BMC",
            ).map((i) => {
              if (i === "TissuePerFat")
                list.push({
                  key: "TissuePerFat",
                  Area: "组织脂肪比（%）",
                  Limb: v.AHA.Limb.TissuePerFat,
                  Leg: v.AHA.Leg.TissuePerFat,
                  Trunk: v.AHA.Trunk.TissuePerFat,
                  Android: v.AHA.Android.TissuePerFat,
                  Gynoid: v.AHA.Gynoid.TissuePerFat,
                  WB: v.AHA.WB.TissuePerFat,
                })
              if (i === "Weight")
                list.push({
                  key: "Weight",
                  Area: "质量合计（kg）",
                  Limb: v.AHA.Limb.Weight,
                  Leg: v.AHA.Leg.Weight,
                  Trunk: v.AHA.Trunk.Weight,
                  Android: v.AHA.Android.Weight,
                  Gynoid: v.AHA.Gynoid.Weight,
                  WB: v.AHA.WB.Weight,
                })
              if (i === "AreaPerFat")
                list.push({
                  key: "AreaPerFat",
                  Area: "区域脂肪比（%）",
                  Limb: v.AHA.Limb.AreaPerFat,
                  Leg: v.AHA.Leg.AreaPerFat,
                  Trunk: v.AHA.Trunk.AreaPerFat,
                  Android: v.AHA.Android.AreaPerFat,
                  Gynoid: v.AHA.Gynoid.AreaPerFat,
                  WB: v.AHA.WB.AreaPerFat,
                })
              if (i === "Tissue")
                list.push({
                  key: "Tissue",
                  Area: "组织（g）",
                  Limb: v.AHA.Limb.Tissue,
                  Leg: v.AHA.Leg.Tissue,
                  Trunk: v.AHA.Trunk.Tissue,
                  Android: v.AHA.Android.Tissue,
                  Gynoid: v.AHA.Gynoid.Tissue,
                  WB: v.AHA.WB.Tissue,
                })
              if (i === "Fat")
                list.push({
                  key: "Fat",
                  Area: "脂肪（g）",
                  Limb: v.AHA.Limb.Fat,
                  Leg: v.AHA.Leg.Fat,
                  Trunk: v.AHA.Trunk.Fat,
                  Android: v.AHA.Android.Fat,
                  Gynoid: v.AHA.Gynoid.Fat,
                  WB: v.AHA.WB.Fat,
                })
              if (i === "Lean")
                list.push({
                  key: "Lean",
                  Area: "肌肉（g）",
                  Limb: v.AHA.Limb.Lean,
                  Leg: v.AHA.Leg.Lean,
                  Trunk: v.AHA.Trunk.Lean,
                  Android: v.AHA.Android.Lean,
                  Gynoid: v.AHA.Gynoid.Lean,
                  WB: v.AHA.WB.Lean,
                })
              if (i === "BMC")
                list.push({
                  key: "BMC",
                  Area: "骨矿盐含量（g）",
                  Limb: v.AHA.Limb.BMC,
                  Leg: v.AHA.Leg.BMC,
                  Trunk: v.AHA.Trunk.BMC,
                  Android: v.AHA.Android.BMC,
                  Gynoid: v.AHA.Gynoid.BMC,
                  WB: v.AHA.WB.BMC,
                })
            })
            return list
          })
          .otherwise(() => [])
      }),
      O.toNullable,
    )
    if (r) setData(r)
  }, [currentScanId, result])

  return (
    <div className={style.main}>
      <div className={style.echarts}>
        <FollowCharts arm={arm} />
      </div>
      <BMI arm={arm} />
      <div className={style.tableBox}>
        <div className={style.title}>成分</div>
        <Table
          className={style.table}
          scroll={{ y: "calc(100vh - 97.5rem)" }}
          size="middle"
          dataSource={data}
          columns={columns}
          pagination={false}
        />
      </div>
    </div>
  )
}
const columns: ColumnsType<DataType> = [
  {
    title: "区域",
    dataIndex: "Area",
    key: "Area",
    width: 145,
  },
  {
    title: "上肢",
    dataIndex: "Limb",
    key: "Limb",
    render: (data) => {
      return <div>{data && !isNaN(data) ? data.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "大腿",
    dataIndex: "Leg",
    key: "Leg",
    render: (data) => {
      return <div>{data && !isNaN(data) ? data.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "躯干",
    dataIndex: "Trunk",
    key: "Trunk",
    render: (data) => {
      return <div>{data && !isNaN(data) ? data.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "Android",
    dataIndex: "Android",
    key: "Android",
    render: (data) => {
      return <div>{data && !isNaN(data) ? data.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "Gynoid",
    dataIndex: "Gynoid",
    key: "Gynoid",
    render: (data) => {
      return <div>{data && !isNaN(data) ? data.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "全身",
    dataIndex: "WB",
    key: "WB",
    render: (data) => {
      return <div>{data && !isNaN(data) ? data.toFixed(3) : "-"}</div>
    },
  },
]
