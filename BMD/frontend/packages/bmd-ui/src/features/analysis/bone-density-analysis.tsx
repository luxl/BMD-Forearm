import {
  CurrentAnalysisScanIdAtom,
  AnalysisResultAtom,
  selectedRowDataAtom,
  CurrentAnalysisScanTypeAtom,
  RoiAtom,
  ValueState,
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
  HandPositionType,
  HandPositionTypeMap,
  LateralSpineBMD_T_Map,
  LateralSpineBMD_TType,
  LateralSpinePositionType,
  LateralSpinePositionTypeMap,
  LeftFemurBMD_T_Map,
  LeftFemurBMD_TType,
  LeftFemurPositionType,
  LeftFemurPositionTypeMap,
  OrthopedicHipPositionType,
  OrthopedicHipPositionTypeMap,
  OrthopedicKneePositionType,
  OrthopedicKneePositionTypeMap,
  OrthostaticSpineBMD_T_Map,
  OrthostaticSpineBMD_TType,
  OrthostaticSpinePositionType,
  OrthostaticSpinePositionTypeMap,
} from "@schema/analysis/analysis-result-schema"
import { ImageRoi, WaterModelRoi } from "@schema/analysis/analysis-roi-schema"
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
    .with("water-model-result", () =>
      A.toTuple<[number, string]>([
        OrthostaticSpineBMD_T_Map[key as OrthostaticSpineBMD_TType] as number,
        key,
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
    .with("orthopedic-hip-result", () =>
      A.toTuple<[number, string]>([
        -1,
        OrthopedicHipPositionTypeMap[
          key as OrthopedicHipPositionType
        ] as string,
      ]),
    )
    .with("orthopedic-knee-result", () =>
      A.toTuple<[number, string]>([
        -1,
        OrthopedicKneePositionTypeMap[
          key as OrthopedicKneePositionType
        ] as string,
      ]),
    )
    .with("hand-result", () =>
      A.toTuple<[number, string]>([
        -1,
        HandPositionTypeMap[key as HandPositionType] as string,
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
  const result = useAtomValue(AnalysisResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [data, setData] = useState<BMDAnalysisDataType[]>([])
  const [row, setRow] = useAtom(selectedRowDataAtom)
  const [currentScanType] = useAtom(CurrentAnalysisScanTypeAtom)
  const [allRoi] = useAtom(RoiAtom)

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
    } else {
      setData([])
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
      {currentScanType === "WaterModel" ? <></> : <BMDAnalysisChartsBox />}
      <div className={style.table}>
        {currentScanType === "WaterModel" ? (
          <WaterModelTable />
        ) : (
          <Table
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
        )}
      </div>
    </div>
  )
}

export const WaterModelTable = () => {
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [data, setData] = useState<BMDAnalysisDataType[]>([])
  const [allRoi] = useAtom(RoiAtom)

  useEffect(() => {
    const r = pipe(
      allRoi,
      D.get(currentScanId),
      O.map((s) => {
        return match<ImageRoi>(s.ImageRoi)
          .with({ Kind: "water-model-roi" }, (v) =>
            pipe(
              v.BoneDensity,
              D.keys,
              A.map((a) => ({ Kind: v.Kind, vv: a })),
              A.map(({ Kind, vv }) => {
                return {
                  key: vv,
                  color: "",
                  name: vv,
                  Area: v.BoneDensity[vv].Area,
                  BMD: v.BoneDensity[vv].BMD,
                  BMC: v.BoneDensity[vv].BMC,
                  Tvalue: 0,
                  Zvalue: 0,
                }
              }),
              F.toMutable,
            ),
          )
          .otherwise(() => [])
      }),
      O.toNullable,
    )
    if (r) {
      setData(r)
    } else {
      setData([])
    }
  }, [allRoi, currentScanId])

  return (
    <Table dataSource={data} columns={WaterModelColumns} pagination={false} />
  )
}
const WaterModelColumns: ColumnsType<BMDAnalysisDataType> = [
  {
    title: "区域",
    dataIndex: "name",
    key: "name",
    width: "25%",
  },
  {
    title: "BMD（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    width: "25%",
    render: (BMD) => {
      return <div>{BMD && !isNaN(BMD) ? BMD.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    width: "25%",
    render: (BMC) => {
      return (
        <div style={{ textAlign: "left" }}>
          {BMC && !isNaN(BMC) ? BMC.toFixed(3) : "-"}
        </div>
      )
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    width: "25%",
    render: (area) => {
      return (
        <div style={{ textAlign: "left" }}>
          {area && !isNaN(area) ? area.toFixed(3) : "-"}
        </div>
      )
    },
  },
]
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
      return <div>{BMD && !isNaN(BMD) ? BMD.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{BMC && !isNaN(BMC) ? BMC.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{area && !isNaN(area) ? area.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "T值",
    width: 80,
    dataIndex: "Tvalue",
    key: "Tvalue",

    render: (t) => {
      return <div>{t && !isNaN(t) ? t.toFixed(2) : "-"}</div>
    },
  },
  {
    title: "Z值",
    width: 80,
    dataIndex: "Zvalue",
    key: "Zvalue",
    render: (z) => {
      return <div>{z && !isNaN(z) ? z.toFixed(3) : "-"}</div>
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
      return <div>{BMD && !isNaN(BMD) ? BMD.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{BMC && !isNaN(BMC) ? BMC.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{area && !isNaN(area) ? area.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "T值",
    width: 80,
    dataIndex: "Tvalue",
    key: "Tvalue",
    render: (t) => {
      return <div>{t && !isNaN(t) ? t.toFixed(2) : "-"}</div>
    },
  },
  {
    title: "Z值",
    width: 80,
    dataIndex: "Zvalue",
    key: "Zvalue",

    render: (z) => {
      return <div>{z && !isNaN(z) ? z.toFixed(2) : "-"}</div>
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
      return <div>{BMD && !isNaN(BMD) ? BMD.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "骨矿盐含量（BMC）",
    dataIndex: "BMC",
    key: "BMC",

    render: (BMC) => {
      return <div>{BMC && !isNaN(BMC) ? BMC.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{area && !isNaN(area) ? area.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "T值",
    width: 80,
    dataIndex: "Tvalue",
    key: "Tvalue",

    render: (t) => {
      return <div>{t && !isNaN(t) ? t.toFixed(2) : "-"}</div>
    },
  },
  {
    title: "Z值",
    width: 80,
    dataIndex: "Zvalue",
    key: "Zvalue",
    render: (z) => {
      return <div>{z && !isNaN(z) ? z.toFixed(2) : "-"}</div>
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
      return <div>{BMD && !isNaN(BMD) ? BMD.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "骨矿盐含量（BMC）",
    dataIndex: "BMC",
    key: "BMC",

    render: (BMC) => {
      return <div>{BMC && !isNaN(BMC) ? BMC.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{area && !isNaN(area) ? area.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "T值",
    width: 80,
    dataIndex: "Tvalue",
    key: "Tvalue",

    render: (t) => {
      return <div>{t && !isNaN(t) ? t.toFixed(2) : "-"}</div>
    },
  },
  {
    title: "Z值",
    width: 80,
    dataIndex: "Zvalue",
    key: "Zvalue",
    render: (z) => {
      return <div>{z && !isNaN(z) ? z.toFixed(2) : "-"}</div>
    },
  },
]
const LateralColumns: ColumnsType<BMDAnalysisDataType> = [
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
    title: "BMD（g/cm²）",
    dataIndex: "BMD",
    key: "BMD",
    render: (BMD) => {
      return <div>{BMD && !isNaN(BMD) ? BMD.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{BMC && !isNaN(BMC) ? BMC.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{area && !isNaN(area) ? area.toFixed(3) : "-"}</div>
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
      return <div>{BMD && !isNaN(BMD) ? BMD.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{BMC && !isNaN(BMC) ? BMC.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{area && !isNaN(area) ? area.toFixed(3) : "-"}</div>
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
      return <div>{BMD && !isNaN(BMD) ? BMD.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{BMC && !isNaN(BMC) ? BMC.toFixed(3) : "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{area && !isNaN(area) ? area.toFixed(3) : "-"}</div>
    },
  },
]
