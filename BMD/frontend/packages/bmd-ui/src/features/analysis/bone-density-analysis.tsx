import {
  CurrentAnalysisScanIdAtom,
  ResultAtom,
} from "@atoms/analysis/analysis-atom"
import { ReportCharts } from "@features/echarts/report-charts"
import { D, O, pipe } from "@mobily/ts-belt"
import { AnalysisResult } from "@schema/analysis/analysis-result-schema"
import style from "@styles/features/analysis/bone-density-analysis.module.scss"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { FC, useEffect, useState } from "react"

type BoneDensity = {
  color: string
  Area: number
  BMD: number
  BMC: number
  Tvalue: number | null
  Zvalue: number | null
}
type DataType = BoneDensity & {
  key: React.Key
}
// 骨密度分析
export const BoneDensityAnalysis: FC<{}> = () => {
  const result = useAtomValue(ResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [data, setData] = useState<DataType[]>([])

  useEffect(() => {
    // const r = pipe(result, O.fromNullable, O.flatMap(D.get(currentScanId)))
    // todo 删除
    const r: AnalysisResult = {
      Kind: "left-femur-result",
      AnalysisId: "asdfasf",
      AHA: {
        FemoralNeckAngle: 1,
        HipJointAxisLength: {
          ComparAvg: 2,
          Left: 3,
        },
        MechanicalAnalysis: {
          Alpha: 2,
          CSA: 3,
          CSMI: 4,
          D1: 1,
          D2: 2,
          D3: 3,
          MechanicalIndex: 4,
          SideView: "aaaa",
          Theta: 5,
          Y: 5,
        },
      },
      BoneDensity: {
        All: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        DownNeck: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        FemoralShaft: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        GreaterTrochanter: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        Neck: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        UpNeck: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
        Wards: {
          Area: 1,
          BMC: 2,
          BMD: 3,
          Tvalue: 4,
          Zvalue: 6,
        },
      },
      Infor: {
        AvgTissueThickness: 55,
        TissuePerFat: 56,
      },
    }
    if (r && r.Kind === "left-femur-result") {
      let colors = [
        "#FA9550",
        "#FFB9B0",
        "#B5C7FF",
        "#B5C7FF",
        "#B5C7FF",
        "#B5C7FF",
        "#92DAB2",
      ]
      let list = pipe(r.BoneDensity, D.keys)
      let data: DataType[] = list.map((s, i) => ({
        color: colors[i] || "#FA9550",
        key: s,
        Area: r.BoneDensity[s].Area,
        BMD: r.BoneDensity[s].BMD,
        BMC: r.BoneDensity[s].BMC,
        Tvalue: r.BoneDensity[s].Tvalue,
        Zvalue: r.BoneDensity[s].Zvalue,
      }))
      setData(data)
    }
  }, [result, currentScanId])

  return (
    <div className={style.main}>
      <div className={style.chart}>
        <ReportCharts height="100%" width="100%" />
      </div>
      <div className={style.table}>
        <Table
          rowClassName={() => "editable-row"}
          bordered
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
    title: "",
    key: "color",
    dataIndex: "color",
    width: 28,
    render: (color) => {
      return (
        <div className={csn(style.color)} style={{ background: color }}></div>
      )
    },
  },
  {
    title: "区域",
    width: 70,
    dataIndex: "Area",
    key: "Area",
    align: "center",
  },
  { title: "骨密度值（g/cm²）", dataIndex: "BMD", key: "BMD", align: "right" },
  {
    title: "标准组对比（%）",
    dataIndex: "BMD",
    key: "BMD",
    align: "right",
  },
  {
    title: "标准组对比（T值）",
    dataIndex: "BMC",
    key: "BMC",
    align: "right",
  },
  {
    title: "同龄组对比（%）",
    dataIndex: "Tvalue",
    key: "Tvalue",
    align: "right",
  },
  {
    title: "同龄组对比（T值）",
    dataIndex: "Zvalue",
    key: "Zvalue",
    align: "right",
  },
]
