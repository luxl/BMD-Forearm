import { FC } from "react"
import style from "@styles/features/analysis/composition-ratio.module.scss"
import csn from "classnames"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import { CompositionCharts } from "@features/echarts/composition-charts"

type Composition = {
  part: string
  fat: number
  muscle: number
  percentile: number
}

type DataType = Composition & {
  key: React.Key
}
// 成分
export const CompositionRatio: FC<{}> = () => {
  return (
    <div className={style.main}>
      <div className={style.echarts}>
        <CompositionCharts />
      </div>
      <div className={style.bmi}>
        <div className={style.title}>世界卫生组织BMI分类</div>
        <div className={style.desc}> BMI=19.9（kg/cm²）</div>
        <div className={style.group}>
          <div className={style.list}>
            {[13, 18.5, 25, 30, 35].map((v, i) => {
              return (
                <div className={style.item} key={i}>
                  {v}
                </div>
              )
            })}
          </div>
          <div className={csn(style.colors, "flex a-center")}>
            {["#B4EEB4", "#64CD65", "#FFEE8C", "#F36F6E"].map((v, i) => {
              return (
                <div
                  className={style.item}
                  key={i}
                  style={{ background: v }}
                ></div>
              )
            })}
          </div>
          <div className={style.list}>
            {[33, 47, 64, 77, 90].map((v, i) => {
              return (
                <div className={style.item} key={i}>
                  {v}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className={style.tableBox}>
        <div className={style.title}>成分</div>
        <Table
          className={style.table}
          bordered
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
    title: "部位",
    dataIndex: "part",
    key: "part",
  },
  { title: "组织（%脂肪）", dataIndex: "fat", key: "fat" },
  { title: "组织（%肌肉）", dataIndex: "muscle", key: "muscle" },
  {
    title: "百分位数）",
    dataIndex: "percentile",
    key: "percentile",
    render: (percentile) => {
      return <div>{percentile ? percentile : "-"}</div>
    },
  },
]
const data: DataType[] = [
  {
    key: 1,
    part: "全身评估",
    fat: 60,
    muscle: 0.789,
    percentile: 0.1,
  },
  {
    key: 2,
    part: "左侧股骨",
    fat: 60,
    muscle: 0.789,
    percentile: 0,
  },
]
