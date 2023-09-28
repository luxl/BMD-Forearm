import {
  CurrentAnalysisScanIdAtom,
  ResultAtom,
} from "@atoms/analysis/analysis-atom"
import { ReportCharts } from "@features/echarts/report-charts"
import { D, O, pipe } from "@mobily/ts-belt"
import {
  AllPositionType,
  LeftFemurPositionType,
  LeftFemurPositionTypeMap,
  OrthostaticSpinePositionTypeMap,
  FullBodyPositionTypeMap,
  ForearmPositionTypeMap,
  OrthostaticSpinePositionType,
  ForearmPositionType,
  FullBodyPositionType,
} from "@schema/analysis/analysis-result-schema"
import style from "@styles/features/analysis/bone-density-analysis.module.scss"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { useAtomValue } from "jotai"
import { FC, useEffect, useState } from "react"
import { match } from "ts-pattern"

type BoneDensity = {
  color: string
  name: string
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
    const r = pipe(
      result,
      O.fromNullable,
      O.flatMap(D.get(currentScanId)),
    ) as any
    if (r && r.BoneDensity) {
      let colors = [
        "#FA9550",
        "#FFB9B0",
        "#B5C7FF",
        "#B5C7FF",
        "#B5C7FF",
        "#B5C7FF",
        "#92DAB2",
      ]
      let list = pipe(r.BoneDensity, D.keys) as AllPositionType[]
      let data: DataType[] = list.map((s, i) => ({
        color: colors[i] || "#FA9550",
        key: s,
        name:
          // todo 未完成
          LeftFemurPositionTypeMap[s as LeftFemurPositionType] ||
          OrthostaticSpinePositionTypeMap[s as OrthostaticSpinePositionType] ||
          ForearmPositionTypeMap[s as ForearmPositionType] ||
          FullBodyPositionTypeMap[s as FullBodyPositionType],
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
          scroll={{ x: "100%", y: "calc(100vh - 85.5rem)" }}
          dataSource={data}
          columns={match(result[currentScanId]?.Kind)
            // todo 未完成
            .with("left-femur-result", () => LeftFemurColumns)
            .with("orthostatic-spine-result", () => OrthostaticSpineColumns)
            .with("full-body-result", () => FullBodyColumns)
            .with("forearm-result", () => ForearmColumns)
            .with("lateral-spine-result", () => LateralColumns)
            .with("orthopedic-knee-result", () => OrthopedicKneeColumns)
            .with("hand-result", () => HandColumns)
            .otherwise(() => LeftFemurColumns)}
          pagination={false}
        />
      </div>
    </div>
  )
}
const LeftFemurColumns: ColumnsType<DataType> = [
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
    dataIndex: "name",
    width: 100,
    key: "name",
    align: "center",
  },
  {
    title: "BMD（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    align: "right",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    align: "right",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    align: "right",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "T值",
    dataIndex: "Tvalue",
    key: "Tvalue",
    align: "right",
    render: (t) => {
      return <div>{Math.round(t * 100) / 100 || "-"}</div>
    },
  },
  {
    title: "Z值",
    dataIndex: "Zvalue",
    key: "Zvalue",
    align: "right",
    render: (z) => {
      return <div>{Math.round(z * 100) / 100 || "-"}</div>
    },
  },
]
const OrthostaticSpineColumns: ColumnsType<DataType> = [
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
    width: 100,
    dataIndex: "name",
    key: "name",
    align: "center",
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    align: "right",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    align: "right",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    align: "right",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "T值",
    dataIndex: "Tvalue",
    key: "Tvalue",
    align: "right",
    render: (t) => {
      return <div>{Math.round(t * 100) / 100 || "-"}</div>
    },
  },
  {
    title: "Z值",
    dataIndex: "Zvalue",
    key: "Zvalue",
    align: "right",
    render: (z) => {
      return <div>{Math.round(z * 100) / 100 || "-"}</div>
    },
  },
]
const FullBodyColumns: ColumnsType<DataType> = [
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
    width: 100,
    dataIndex: "name",
    key: "name",
    align: "center",
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    align: "right",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "骨矿盐含量（BMC）",
    dataIndex: "BMC",
    key: "BMC",
    align: "right",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    align: "right",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "T值",
    dataIndex: "Tvalue",
    key: "Tvalue",
    align: "right",
    render: (t) => {
      return <div>{Math.round(t * 100) / 100 || "-"}</div>
    },
  },
  {
    title: "Z值",
    dataIndex: "Zvalue",
    key: "Zvalue",
    align: "right",
    render: (z) => {
      return <div>{Math.round(z * 100) / 100 || "-"}</div>
    },
  },
]
const ForearmColumns: ColumnsType<DataType> = [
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
    width: 100,
    dataIndex: "name",
    key: "name",
    align: "center",
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    align: "right",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "骨矿盐含量（BMC）",
    dataIndex: "BMC",
    key: "BMC",
    align: "right",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    align: "right",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "T值",
    dataIndex: "Tvalue",
    key: "Tvalue",
    align: "right",
    render: (t) => {
      return <div>{Math.round(t * 100) / 100 || "-"}</div>
    },
  },
  {
    title: "Z值",
    dataIndex: "Zvalue",
    key: "Zvalue",
    align: "right",
    render: (z) => {
      return <div>{Math.round(z * 100) / 100 || "-"}</div>
    },
  },
]
const LateralColumns: ColumnsType<DataType> = [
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
    title: "",
    width: 100,
    dataIndex: "name",
    key: "name",
    align: "center",
  },
  {
    title: "BMD（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    align: "right",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    align: "right",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    align: "right",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
]
const OrthopedicKneeColumns: ColumnsType<DataType> = [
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
    title: "",
    width: 100,
    dataIndex: "name",
    key: "name",
    align: "center",
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    align: "right",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    align: "right",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    align: "right",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
]
const HandColumns: ColumnsType<DataType> = [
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
    width: 100,
    dataIndex: "name",
    key: "name",
    align: "center",
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    align: "right",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "骨矿盐含量（BMC）",
    dataIndex: "BMC",
    key: "BMC",
    align: "right",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    align: "right",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "T值",
    dataIndex: "Tvalue",
    key: "Tvalue",
    align: "right",
    render: (t) => {
      return <div>{Math.round(t * 100) / 100 || "-"}</div>
    },
  },
  {
    title: "Z值",
    dataIndex: "Zvalue",
    key: "Zvalue",
    align: "right",
    render: (z) => {
      return <div>{Math.round(z * 100) / 100 || "-"}</div>
    },
  },
]
