import {
  CurrentAnalysisScanIdAtom,
  ResultAtom,
  selectedRowDataAtom,
} from "@atoms/analysis/analysis-atom"
import { BMDAnalysisChartsBox } from "@features/echarts/bmd-analysis-charts"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  AllPositionType,
  ForearmBMD_TType,
  ForearmBMD_T_Map,
  ForearmPositionType,
  ForearmPositionTypeMap,
  FullBodyBMD_TType,
  FullBodyBMD_T_Map,
  FullBodyPositionType,
  FullBodyPositionTypeMap,
  LateralSpineBMD_TType,
  LateralSpineBMD_T_Map,
  LeftFemurBMD_TType,
  LeftFemurBMD_T_Map,
  LeftFemurPositionType,
  LeftFemurPositionTypeMap,
  OrthostaticSpineBMD_TType,
  OrthostaticSpineBMD_T_Map,
  OrthostaticSpinePositionType,
  OrthostaticSpinePositionTypeMap,
} from "@schema/analysis/analysis-result-schema"
import style from "@styles/features/analysis/bone-density-analysis.module.scss"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { FC, useEffect, useMemo, useState } from "react"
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
export type BMDAnalysisDataType = BoneDensity & {
  key: string
}
// 骨密度分析
export const BoneDensityAnalysis: FC<{}> = () => {
  const result = useAtomValue(ResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [data, setData] = useState<BMDAnalysisDataType[]>([])
  const [row, setRow] = useAtom(selectedRowDataAtom)

  useEffect(() => {
    const r = pipe(
      result,
      O.fromNullable,
      O.flatMap(D.get(currentScanId)),
    ) as any
    if (r && r.BoneDensity) {
      let colors = ["#F36F6E", "#F1B580", "#FFEE8C", "#B4EEB4", "#64CD65"]
      let list = pipe(r.BoneDensity, D.keys) as AllPositionType[]
      let data: BMDAnalysisDataType[] = list.map((s, i) => {
        let num = match(r.Kind)
          .with(
            "left-femur-result",
            () => LeftFemurBMD_T_Map[s as LeftFemurBMD_TType],
          )
          .with(
            "orthostatic-spine-result",
            () => OrthostaticSpineBMD_T_Map[s as OrthostaticSpineBMD_TType],
          )
          .with("forearm-result", () => ForearmBMD_T_Map[s as ForearmBMD_TType])
          .with(
            "full-body-result",
            () => FullBodyBMD_T_Map[s as FullBodyBMD_TType],
          )
          .with(
            "lateral-spine-result",
            () => LateralSpineBMD_T_Map[s as LateralSpineBMD_TType],
          )
          .otherwise(() => () => LeftFemurBMD_T_Map[s as LeftFemurBMD_TType])
        let bmd = pipe(
          result[currentScanId],
          O.fromNullable,
          O.flatMap(D.get("BmdTChartResult")),
          O.flatMap((s) => s.BMD_T.filter((v) => v.Label === num)),
          O.flatMap(A.head),
          O.flatMap((s) => s.BMD),
          O.getWithDefault([] as number[]),
          F.toMutable,
        )
        let color = ""
        for (let i = 0; i < bmd?.length; i++) {
          let curr = bmd[i]
          let next = bmd[i + 1]
          if (bmd[0] && r.BoneDensity[s].BMD < Math.min(...bmd)) {
            color = "#F36F6E"
          }
          if (r.BoneDensity[s].BMD > Math.max(...bmd)) {
            color = "#64CD65"
          }
          if (r.BoneDensity[s].BMD === curr) {
            color = colors[i] || ""
          }
          if (
            curr &&
            next &&
            r.BoneDensity[s].BMD > curr &&
            r.BoneDensity[s].BMD < next
          ) {
            color = colors[i] || ""
          }
        }
        return {
          color,
          key: s,
          name:
            // todo 未完成
            LeftFemurPositionTypeMap[s as LeftFemurPositionType] ||
            OrthostaticSpinePositionTypeMap[
              s as OrthostaticSpinePositionType
            ] ||
            ForearmPositionTypeMap[s as ForearmPositionType] ||
            FullBodyPositionTypeMap[s as FullBodyPositionType],
          Area: r.BoneDensity[s].Area,
          BMD: r.BoneDensity[s].BMD,
          BMC: r.BoneDensity[s].BMC,
          Tvalue: r.BoneDensity[s].Tvalue,
          Zvalue: r.BoneDensity[s].Zvalue,
        }
      })
      if (data[0]) setRow(data[0])
      setData(data)
    }
  }, [result, currentScanId])

  const setRowClassName = (record: BMDAnalysisDataType) => {
    return row && row.key === record.key ? "selectedRow" : ""
  }

  const onClickRow = (record: BMDAnalysisDataType) => {
    return {
      onClick: () => {
        if (row && record.key === row.key) return
        setRow(record)
      },
    }
  }
  const isShowCharts = useMemo(() => {
    const r = pipe(result, O.fromNullable, O.flatMap(D.get(currentScanId)))
    return match(r?.Kind)
      .with(
        "orthostatic-spine-result",
        "left-femur-result",
        "right-femur-result",
        "biFemur-result",
        "full-body-result",
        "lateral-spine-result",
        "forearm-result",
        () => true,
      )
      .otherwise(() => false)
  }, [result, currentScanId])

  return (
    <div className={style.main}>
      <div className={csn(isShowCharts ? "" : "hidden")}>
        <BMDAnalysisChartsBox />
      </div>
      <div className={style.table}>
        <Table
          bordered
          scroll={isShowCharts ? { x: "100%", y: "calc(100vh - 84rem)" } : {}}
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
          onRow={onClickRow}
          rowClassName={setRowClassName}
        />
      </div>
    </div>
  )
}
const LeftFemurColumns: ColumnsType<BMDAnalysisDataType> = [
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
const OrthostaticSpineColumns: ColumnsType<BMDAnalysisDataType> = [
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
const FullBodyColumns: ColumnsType<BMDAnalysisDataType> = [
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
const ForearmColumns: ColumnsType<BMDAnalysisDataType> = [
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
const LateralColumns: ColumnsType<BMDAnalysisDataType> = [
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
const OrthopedicKneeColumns: ColumnsType<BMDAnalysisDataType> = [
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
const HandColumns: ColumnsType<BMDAnalysisDataType> = [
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
