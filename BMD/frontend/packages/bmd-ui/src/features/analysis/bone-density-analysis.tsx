import {
  CurrentAnalysisScanIdAtom,
  ResultAtom,
  selectedRowDataAtom,
} from "@atoms/analysis/analysis-atom"
import { BMDAnalysisChartsBox } from "@features/echarts/bmd-analysis-charts"
import { A, D, F, O, pipe } from "@mobily/ts-belt"
import {
  AllPositionType,
  AnalysisResult,
  AnalysisResultKind,
  BmdTChartResult,
  BoneDensity,
  ForearmBMD_T_Map,
  ForearmBMD_TType,
  ForearmPositionType,
  ForearmPositionTypeMap,
  FullBodyBMD_T_Map,
  FullBodyBMD_TType,
  FullBodyPositionType,
  FullBodyPositionTypeMap,
  LateralSpineBMD_T_Map,
  LateralSpineBMD_TType,
  LateralSpinePositionType,
  LateralSpinePositionTypeMap,
  LeftFemurBMD_T_Map,
  LeftFemurBMD_TType,
  LeftFemurPositionType,
  LeftFemurPositionTypeMap,
  OrthostaticSpineBMD_T_Map,
  OrthostaticSpineBMD_TType,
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

type BoneDensityWithColor = {
  color: string
  name: string
  Area: number
  BMD: number
  BMC: number
  Tvalue: number | null
  Zvalue: number | null
}
export type BMDAnalysisDataType = BoneDensityWithColor & {
  key: string
}

export const toAysDataType = (
  kind: AnalysisResultKind,
  key: AllPositionType,
  bmdChartResult: BmdTChartResult | null | undefined,
  boneDensity: BoneDensity,
) => {
  const colors = ["#F36F6E", "#F1B580", "#FFEE8C", "#B4EEB4", "#64CD65"]
  const [num, name] = match(kind)
    .with("left-femur-result", () =>
      A.toTuple<[number, string]>([
        LeftFemurBMD_T_Map[key as LeftFemurBMD_TType] as number,
        LeftFemurPositionTypeMap[key as LeftFemurPositionType] as string,
      ]),
    )
    .with("right-femur-result", () =>
      A.toTuple<[number, string]>([
        LeftFemurBMD_T_Map[key as LeftFemurBMD_TType] as number,
        LeftFemurPositionTypeMap[key as LeftFemurPositionType] as string,
      ]),
    )
    .with("orthostatic-spine-result", () =>
      A.toTuple<[number, string]>([
        OrthostaticSpineBMD_T_Map[key as OrthostaticSpineBMD_TType] as number,
        OrthostaticSpinePositionTypeMap[
          key as OrthostaticSpinePositionType
        ] as string,
      ]),
    )
    .with("forearm-result", () =>
      A.toTuple<[number, string]>([
        ForearmBMD_T_Map[key as ForearmBMD_TType] as number,
        ForearmPositionTypeMap[key as ForearmPositionType] as string,
      ]),
    )
    .with("full-body-result", () =>
      A.toTuple<[number, string]>([
        FullBodyBMD_T_Map[key as FullBodyBMD_TType] as number,
        FullBodyPositionTypeMap[key as FullBodyPositionType] as string,
      ]),
    )
    .with("lateral-spine-result", () =>
      A.toTuple<[number, string]>([
        LateralSpineBMD_T_Map[key as LateralSpineBMD_TType] as number,
        LateralSpinePositionTypeMap[key as LateralSpinePositionType] as string,
      ]),
    )
    .otherwise(() => [-1, ""])

  const bmd = pipe(
    bmdChartResult,
    O.fromNullable,
    O.flatMap((v) =>
      pipe(
        v.BMD_T,
        A.find((vv) => vv.Label === num),
      ),
    ),
    O.map((v) => v.BMD),
    O.getWithDefault(A.makeEmpty()),
  )

  let color = ""
  for (let i = 0; i < bmd.length; i++) {
    let curr = bmd[i]
    let next = bmd[i + 1]
    if (bmd[0] && boneDensity.BMD < Math.min(...bmd)) {
      color = "#FF0000"
    }
    if (boneDensity.BMD > Math.max(...bmd)) {
      color = "#008100"
    }
    if (boneDensity.BMD === curr) {
      color = colors[i] || ""
    }
    if (curr && next && boneDensity.BMD > curr && boneDensity.BMD < next) {
      color = colors[i] || "#64CD65"
    }
  }

  return {
    color: color,
    key: key,
    name: name,
    ...boneDensity,
  }
}

// 骨密度分析
export const BoneDensityAnalysis: FC<{}> = () => {
  const result = useAtomValue(ResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [data, setData] = useState<BMDAnalysisDataType[]>([])
  const [row, setRow] = useAtom(selectedRowDataAtom)

  useEffect(() => {
    const colors = ["#F36F6E", "#F1B580", "#FFEE8C", "#B4EEB4", "#64CD65"]
    const r = pipe(
      result,
      D.get(currentScanId),
      O.map((s) => {
        return match<AnalysisResult, BMDAnalysisDataType[]>(s)
          .with({ Kind: "orthostatic-spine-result" }, (v) =>
            pipe(
              v.BoneDensity,
              D.keys,
              A.filter((a) => {
                // filter ignored spines
                if (!v.IgnoredSpines) {
                  return true
                }
                return pipe(
                  v.IgnoredSpines,
                  A.reduce(true, (acc, curr) =>
                    a === curr ? acc : !a.includes(curr) && acc,
                  ),
                )
              }),
              A.map((a) => ({ Kind: v.Kind, vv: a })),
              A.map(({ Kind, vv }) => {
                return toAysDataType(
                  Kind,
                  vv,
                  s.BmdTChartResult,
                  v.BoneDensity[vv],
                )
              }),
              F.toMutable,
            ),
          )
          .with(
            { Kind: "left-femur-result" },
            { Kind: "right-femur-result" },
            { Kind: "forearm-result" },
            { Kind: "full-body-result" },
            { Kind: "lateral-spine-result" },
            { Kind: "hand-result" },
            { Kind: "kid-result" },
            { Kind: "orthopedic-hip-result" },
            { Kind: "orthopedic-knee-result" },
            { Kind: "small-animal-result" },
            { Kind: "atypical-femur-result" },
            (v) =>
              pipe(
                v.BoneDensity,
                D.keys,
                A.map((a) => ({ Kind: v.Kind, vv: a })),
                A.map(({ Kind, vv }) => {
                  return toAysDataType(
                    Kind,
                    vv,
                    s.BmdTChartResult,
                    v.BoneDensity[vv],
                  )
                }),
                F.toMutable,
              ),
          )
          .otherwise(() => [])
      }),
      O.toNullable,
    )
    if (r) {
      if (r[0]) {
        setRow(r[0])
      }
      setData(r)
    }
    return

    // if (r && r.BoneDensity) {
    //   let colors = ["#F36F6E", "#F1B580", "#FFEE8C", "#B4EEB4", "#64CD65"]
    //   let list = pipe(r.BoneDensity, D.keys) as AllPositionType[]
    //   let data: BMDAnalysisDataType[] = list
    //     .filter((k) => {
    //       return true
    //     })
    //     .map((s, i) => {
    //       let num = match(r.Kind)
    //         .with(
    //           "left-femur-result",
    //           () => LeftFemurBMD_T_Map[s as LeftFemurBMD_TType],
    //         )
    //         .with(
    //           "right-femur-result",
    //           () => LeftFemurBMD_T_Map[s as LeftFemurBMD_TType],
    //         )
    //         .with(
    //           "bif-femur-result",
    //           () => LeftFemurBMD_T_Map[s as LeftFemurBMD_TType],
    //         )
    //         .with(
    //           "orthostatic-spine-result",
    //           () => OrthostaticSpineBMD_T_Map[s as OrthostaticSpineBMD_TType],
    //         )
    //         .with(
    //           "forearm-result",
    //           () => ForearmBMD_T_Map[s as ForearmBMD_TType],
    //         )
    //         .with(
    //           "full-body-result",
    //           () => FullBodyBMD_T_Map[s as FullBodyBMD_TType],
    //         )
    //         .with(
    //           "lateral-spine-result",
    //           () => LateralSpineBMD_T_Map[s as LateralSpineBMD_TType],
    //         )
    //         .otherwise(() => {})
    //       let bmd = pipe(
    //         result[currentScanId]?.BmdTChartResult,
    //         O.fromNullable,
    //         O.flatMap((s) => s.BMD_T.filter((v) => v.Label === num)),
    //         O.flatMap(A.head),
    //         O.flatMap((s) => s.BMD),
    //         O.getWithDefault([] as number[]),
    //         F.toMutable,
    //       )
    //       let color = ""
    //       for (let i = 0; i < bmd?.length; i++) {
    //         let curr = bmd[i]
    //         let next = bmd[i + 1]
    //         if (bmd[0] && r.BoneDensity[s].BMD < Math.min(...bmd)) {
    //           color = "#FF0000"
    //         }
    //         if (r.BoneDensity[s].BMD > Math.max(...bmd)) {
    //           color = "#008100"
    //         }
    //         if (r.BoneDensity[s].BMD === curr) {
    //           color = colors[i] || ""
    //         }
    //         if (
    //           curr &&
    //           next &&
    //           r.BoneDensity[s].BMD > curr &&
    //           r.BoneDensity[s].BMD < next
    //         ) {
    //           color = colors[i] || "#64CD65"
    //         }
    //       }
    //       return {
    //         color,
    //         key: s,
    //         name:
    //           // todo 未完成
    //           LeftFemurPositionTypeMap[s as LeftFemurPositionType] ||
    //           OrthostaticSpinePositionTypeMap[
    //             s as OrthostaticSpinePositionType
    //           ] ||
    //           ForearmPositionTypeMap[s as ForearmPositionType] ||
    //           LateralSpinePositionTypeMap[s as LateralSpinePositionType] ||
    //           OrthopedicHipPositionTypeMap[s as OrthopedicHipPositionType] ||
    //           FullBodyPositionTypeMap[s as FullBodyPositionType],
    //         Area: r.BoneDensity[s].Area,
    //         BMD: r.BoneDensity[s].BMD,
    //         BMC: r.BoneDensity[s].BMC,
    //         Tvalue: r.BoneDensity[s].Tvalue,
    //         Zvalue: r.BoneDensity[s].Zvalue,
    //       }
    //     })
    //   if (data[0]) setRow(data[0])
    //   setData(data)
    // } else {
    //   setData([])
    //   setRow(D.makeEmpty())
    // }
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
        "orthopedic-hip-result",
        () => true,
      )
      .otherwise(() => false)
  }, [result, currentScanId])

  return (
    <div className={style.main}>
      <BMDAnalysisChartsBox />
      <div className={style.table}>
        <Table
          bordered
          scroll={isShowCharts ? { x: "100%", y: "calc(100vh - 87rem)" } : {}}
          dataSource={data}
          columns={match(result[currentScanId]?.Kind)
            // todo 未完成
            .with("left-femur-result", () => LeftFemurColumns)
            .with("right-femur-result", () => LeftFemurColumns)
            .with("orthostatic-spine-result", () => OrthostaticSpineColumns)
            .with("full-body-result", () => FullBodyColumns)
            .with("forearm-result", () => ForearmColumns)
            .with("lateral-spine-result", () => LateralColumns)
            .with("orthopedic-knee-result", () => OrthopedicKneeColumns)
            .otherwise(() => OtherColumns)}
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
    width: 36,
    render: (color) => {
      return (
        <div className={csn(style.color)} style={{ background: color }}></div>
      )
    },
  },
  {
    title: "区域",
    dataIndex: "name",
    width: 80,
    key: "name",
  },
  {
    title: "BMD（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "T值",
    width: 80,
    dataIndex: "Tvalue",
    key: "Tvalue",

    render: (t) => {
      return <div>{Math.round(t * 100) / 100 || "-"}</div>
    },
  },
  {
    title: "Z值",
    width: 80,
    dataIndex: "Zvalue",
    key: "Zvalue",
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
    width: 36,
    render: (color) => {
      return (
        <div className={csn(style.color)} style={{ background: color }}></div>
      )
    },
  },
  {
    title: "区域",
    width: 80,
    dataIndex: "name",
    key: "name",
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "T值",
    width: 80,
    dataIndex: "Tvalue",
    key: "Tvalue",
    render: (t) => {
      return <div>{Math.round(t * 100) / 100 || "-"}</div>
    },
  },
  {
    title: "Z值",
    width: 80,
    dataIndex: "Zvalue",
    key: "Zvalue",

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
    width: 36,
    render: (color) => {
      return (
        <div className={csn(style.color)} style={{ background: color }}></div>
      )
    },
  },
  {
    title: "区域",
    width: 80,
    dataIndex: "name",
    key: "name",
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "骨矿盐含量（BMC）",
    dataIndex: "BMC",
    key: "BMC",

    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "T值",
    width: 80,
    dataIndex: "Tvalue",
    key: "Tvalue",

    render: (t) => {
      return <div>{Math.round(t * 100) / 100 || "-"}</div>
    },
  },
  {
    title: "Z值",
    width: 80,
    dataIndex: "Zvalue",
    key: "Zvalue",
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
    width: 36,
    render: (color) => {
      return (
        <div className={csn(style.color)} style={{ background: color }}></div>
      )
    },
  },
  {
    title: "区域",
    width: 80,
    dataIndex: "name",
    key: "name",
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "骨矿盐含量（BMC）",
    dataIndex: "BMC",
    key: "BMC",

    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "T值",
    width: 80,
    dataIndex: "Tvalue",
    key: "Tvalue",

    render: (t) => {
      return <div>{Math.round(t * 100) / 100 || "-"}</div>
    },
  },
  {
    title: "Z值",
    width: 80,
    dataIndex: "Zvalue",
    key: "Zvalue",
    render: (z) => {
      return <div>{Math.round(z * 100) / 100 || "-"}</div>
    },
  },
]
const LateralColumns: ColumnsType<BMDAnalysisDataType> = [
  {
    title: "区域",
    width: 80,
    dataIndex: "name",
    key: "name",
  },
  {
    title: "BMD（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
]
const OrthopedicKneeColumns: ColumnsType<BMDAnalysisDataType> = [
  {
    title: "",
    width: 80,
    dataIndex: "name",
    key: "name",
  },
  {
    title: "骨密度值（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
]
const OtherColumns: ColumnsType<BMDAnalysisDataType> = [
  {
    title: "区域",
    width: 80,
    dataIndex: "name",
    key: "name",
  },
  {
    title: "BMD（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    render: (BMD) => {
      return <div>{Math.round(BMD * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{Math.round(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{Math.round(area * 1000) / 1000 || "-"}</div>
    },
  },
]
