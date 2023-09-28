import { FC, useEffect, useState } from "react"
import style from "@styles/features/analysis/bone-density-analysis.module.scss"
import csn from "classnames"
import EchartsModule from "@features/echarts/bone-analysis-charts"
import { Select, Table } from "antd"
import { ColumnsType } from "antd/es/table"
import { DateTime } from "luxon"
import { FollowCharts } from "@features/echarts/follow-charts"
import { useAtomValue } from "jotai"
import {
  CurrentAnalysisScanIdAtom,
  ResultAtom,
} from "@atoms/analysis/analysis-atom"
import { D, O, pipe } from "@mobily/ts-belt"
import {
  AllPositionType,
  ForearmPositionType,
  ForearmPositionTypeMap,
  FullBodyPositionType,
  FullBodyPositionTypeMap,
  LeftFemurPositionType,
  LeftFemurPositionTypeMap,
  OrthostaticSpinePositionType,
  OrthostaticSpinePositionTypeMap,
} from "@schema/analysis/analysis-result-schema"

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
  const result = useAtomValue(ResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [data, setData] = useState<DataType[]>(defaultData)
  const [areaList, setAreaList] = useState<
    { label: string; value: AllPositionType }[]
  >([])

  useEffect(() => {
    const r = pipe(
      result,
      O.fromNullable,
      O.flatMap(D.get(currentScanId)),
    ) as any
    if (r && r.BoneDensity) {
      let list = pipe(r.BoneDensity, D.keys) as AllPositionType[]
      let area: { label: string; value: AllPositionType }[] = list.map(
        (s, i) => ({
          value: s,
          label:
            // todo 未完成
            LeftFemurPositionTypeMap[s as LeftFemurPositionType] ||
            OrthostaticSpinePositionTypeMap[
              s as OrthostaticSpinePositionType
            ] ||
            ForearmPositionTypeMap[s as ForearmPositionType] ||
            FullBodyPositionTypeMap[s as FullBodyPositionType],
        }),
      )
      setAreaList(area)
    }
  }, [result, currentScanId])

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
              placeholder="请选择"
              className={style.select}
              onChange={(e) => console.log(e)}
              options={areaList}
            />
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.title}>变量</div>
            <Select
              className={style.select}
              placeholder="请选择"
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
const defaultData: DataType[] = [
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
