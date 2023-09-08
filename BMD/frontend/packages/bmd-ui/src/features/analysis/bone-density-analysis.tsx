import { BoneCharts } from "@features/echarts/bone-charts"
import style from "@styles/features/analysis/bone-density-analysis.module.scss"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { FC } from "react"

type BoneDensity = {
  color: string
  region: string
  BMD: number
  standardGroup: number
  standardGroupT: number
  age: number
  ageT: number
}
type DataType = BoneDensity & {
  key: React.Key
}
// 骨密度分析
export const BoneDensityAnalysis: FC<{}> = () => {
  return (
    <div className={style.main}>
      <div className={style.chart}>
        <BoneCharts />
      </div>
      <div className={style.table}>
        <Table
          rowClassName={() => "editable-row"}
          bordered
          scroll={{ y: "calc(100vh - 85.5rem)" }}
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
    dataIndex: "region",
    key: "region",
    align: "center",
  },
  { title: "骨密度值（g/cm²）", dataIndex: "BMD", key: "BMD", align: "right" },
  {
    title: "标准组对比（%）",
    dataIndex: "standardGroup",
    key: "standardGroup",
    align: "right",
  },
  {
    title: "标准组对比（T值）",
    dataIndex: "standardGroupT",
    key: "standardGroupT",
    align: "right",
  },
  { title: "同龄组对比（%）", dataIndex: "age", key: "age", align: "right" },
  {
    title: "同龄组对比（T值）",
    dataIndex: "ageT",
    key: "ageT",
    align: "right",
  },
]
const data: DataType[] = [
  {
    key: 1,
    color: "#FA9550",
    region: "腰椎1",
    BMD: 0.789,
    standardGroup: 78,
    standardGroupT: 1.0,
    age: 78,
    ageT: 1.0,
  },
  {
    key: 2,
    color: "#FFB9B0",
    region: "腰椎2",
    BMD: 0.789,
    standardGroup: -78,
    standardGroupT: -1.0,
    age: 78,
    ageT: -1.0,
  },
  {
    key: 3,
    color: "#B5C7FF",
    region: "腰椎3",
    BMD: 0.789,
    standardGroup: 78,
    standardGroupT: -1.0,
    age: 78,
    ageT: -1.0,
  },
  {
    key: 4,
    color: "#B5C7FF",
    region: "腰椎1",
    BMD: 0.789,
    standardGroup: 78,
    standardGroupT: 1.0,
    age: 78,
    ageT: 1.0,
  },
  {
    key: 5,
    color: "#B5C7FF",
    region: "腰椎1",
    BMD: 0.789,
    standardGroup: 78,
    standardGroupT: 1.0,
    age: 78,
    ageT: 1.0,
  },
  {
    key: 6,
    color: "#B5C7FF",
    region: "腰椎1",
    BMD: 0.789,
    standardGroup: 78,
    standardGroupT: 1.0,
    age: 78,
    ageT: 1.0,
  },
  {
    key: 7,
    color: "#FA9550",
    region: "腰椎1",
    BMD: 0.789,
    standardGroup: 78,
    standardGroupT: 1.0,
    age: 78,
    ageT: 1.0,
  },
  {
    key: 8,
    color: "#92DAB2",
    region: "腰椎1",
    BMD: 0.789,
    standardGroup: 78,
    standardGroupT: 1.0,
    age: 78,
    ageT: 1.0,
  },
]
