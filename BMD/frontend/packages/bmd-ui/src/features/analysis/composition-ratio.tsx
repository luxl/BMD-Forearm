import { FollowCharts } from "@features/echarts/follow-charts"
import style from "@styles/features/analysis/composition-ratio.module.scss"
import ArmIcon from "@assets/icons/analysis/composition-ratio-arm.svg"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { FC, useMemo, useState } from "react"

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
  const [arm, setArm] = useState(18.9)

  const left = useMemo(() => {
    let list = [13, 18.5, 25, 30, 35]
    let num = -1
    let min = Math.min(...list)
    let max = Math.max(...list)
    for (let i = 0; i < list.length; i++) {
      let curr = list[i]
      let next = list[i + 1]
      if (curr && curr === arm) {
        num = 25 * i
      }
      if (curr && next && arm > curr && arm < next) {
        num = 25 * i + ((arm - curr) / (next - curr)) * 25
      }
      if (min && max && arm < min && arm > max) {
        num = -1
      }
    }
    return num
  }, [arm])
  return (
    <div className={style.main}>
      <div className={style.echarts}>
        <FollowCharts />
      </div>
      <div className={style.bmi}>
        <div className={style.title}>世界卫生组织BMI分类</div>
        <div className={style.desc}> BMI={arm}（kg/cm²）</div>
        <div className={style.group}>
          <div
            className={style.arm}
            style={
              left >= 0
                ? { left: "calc(" + left + "% - 5.5px)" }
                : { display: "none" }
            }
          >
            <ArmIcon />
          </div>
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
