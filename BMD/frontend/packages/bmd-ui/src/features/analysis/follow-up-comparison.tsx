import { FC } from "react"
import style from "@styles/features/analysis/bone-density-analysis.module.scss"
import csn from "classnames"
import EchartsModule from "@features/echarts/bone-analysis-charts"
import { Select, Table } from "antd"
import { ColumnsType } from "antd/es/table"
import { DateTime } from "luxon"
import { FollowCharts } from "@features/echarts/follow-charts"

type BoneDensity = {
  scanTime: DateTime
  age: number
  BMD: number
  relative: number
  relativePercentage: number
}
type DataType = BoneDensity & {
  key: React.Key
}
// 随访对比
export const FollowUpComparison: FC<{}> = () => {
  return (
    <div className={style.main}>
      <div className={style.chart}>
        <FollowCharts />
      </div>
      <div className={style.followTable}>
        <div className={csn(style.filter, "flex a-center")}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.title}>区域</div>
            <Select
              value={"1"}
              className={style.select}
              onChange={(e) => console.log(e)}
              options={[
                { value: "all", label: "全部" },
                { value: "1", label: "颈" },
                { value: "2", label: "股骨颈上部" },
                { value: "3", label: "股骨颈下半部" },
                { value: "4", label: "wards三角" },
                { value: "5", label: "大粗隆" },
                { value: "6", label: "股骨干" },
              ]}
            />
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.title}>变量</div>
            <Select
              className={style.select}
              value={"1"}
              onChange={(e) => console.log(e)}
              options={[
                { value: "1", label: "骨密度" },
                { value: "2", label: "骨密度2" },
              ]}
            />
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.title}>统计值</div>
            <Select
              value={"1"}
              className={style.select}
              onChange={(e) => console.log(e)}
              options={[
                { value: "1", label: "数值变化对比" },
                { value: "2", label: "数值变化对比2" },
              ]}
            />
          </div>
        </div>
        <Table
          scroll={{ y: "calc(100vh - 91rem)" }}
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
    title: "扫描时间",
    dataIndex: "scanTime",
    key: "scanTime",
    render: (time: DateTime) => {
      return <div>{time.toFormat("yyyy-LL-dd hh:mm:ss")}</div>
    },
  },
  { title: "年龄（岁）", dataIndex: "age", key: "age" },
  { title: "骨密度值（g/cm²）", dataIndex: "BMD", key: "BMD" },
  { title: "相对变化（g/cm²）", dataIndex: "relative", key: "relative" },
  {
    title: "相对变化（%）",
    dataIndex: "relativePercentage",
    key: "relativePercentage",
  },
]
const data: DataType[] = [
  {
    key: 1,
    scanTime: DateTime.now(),
    age: 60,
    BMD: 0.789,
    relative: 0.1,
    relativePercentage: 22,
  },
  {
    key: 2,
    scanTime: DateTime.now(),
    age: 60,
    BMD: 0.789,
    relative: 0.1,
    relativePercentage: 22,
  },
  {
    key: 3,
    scanTime: DateTime.now(),
    age: 60,
    BMD: 0.789,
    relative: 0.1,
    relativePercentage: 22,
  },
  {
    key: 4,
    scanTime: DateTime.now(),
    age: 60,
    BMD: 0.789,
    relative: 0.1,
    relativePercentage: 22,
  },
  {
    key: 5,
    scanTime: DateTime.now(),
    age: 60,
    BMD: 0.789,
    relative: 0.1,
    relativePercentage: 22,
  },
  {
    key: 6,
    scanTime: DateTime.now(),
    age: 60,
    BMD: 0.789,
    relative: 0.1,
    relativePercentage: 22,
  },
  {
    key: 7,
    scanTime: DateTime.now(),
    age: 60,
    BMD: 0.789,
    relative: 0.1,
    relativePercentage: 22,
  },
]
