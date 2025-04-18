import {
  AnalysisResultAtom,
  currentAnalysisPatientAtom,
  CurrentAnalysisScanIdAtom,
  CurrentAnalysisScanTypeAtom,
  Numerical,
  RoiAtom,
  selectedRowDataAtom,
} from "@atoms/analysis/analysis-atom"
import { CurrentStudyInfoAtom } from "@atoms/report/report-atom"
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
} from "@schema/analysis/analysis-result-schema"
import { ImageRoi } from "@schema/analysis/analysis-roi-schema"
import style from "@styles/features/analysis/bone-density-analysis.module.scss"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import csn from "classnames"
import { useAtom, useAtomValue } from "jotai"
import { DateTime } from "luxon"
import { FC, useEffect, useMemo, useState } from "react"
import { match, P } from "ts-pattern"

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
  const [num, name] = match(kind)
    .with("forearm-result", () =>
      A.toTuple<[number, string]>([
        ForearmBMD_T_Map[key as ForearmBMD_TType] as number,
        ForearmPositionTypeMap[key as ForearmPositionType] as string,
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
  const bmds =
    (bmd.length > 0 &&
      bmdChartResult?.Tvalue.map((s, k) => ({
        value: bmd[k],
        color: match(s)
          .with(P.number.lte(-5), () => "#F36F6E")
          .with(-1, () => "#64CD65")
          .with(-2, () => "#B4EEB4")
          .with(-3, () => "#FFEE8C")
          .with(-4, () => "#F1B580")
          .otherwise(() => "#64CD65"),
      }))) ||
    []
  for (let i = 0; i < bmds.length; i++) {
    let curr = bmd[i]
    let next = bmd[i + 1]
    if (bmd[0] && boneDensity.BMD < Math.min(...bmd)) {
      color = "#F36F6E"
    }
    if (boneDensity.BMD > Math.max(...bmd)) {
      color = "#64CD65"
    }
    if (boneDensity.BMD === curr) {
      color = bmds[i]?.color || ""
    }
    if (curr && next && boneDensity.BMD > curr && boneDensity.BMD < next) {
      color = bmds[i]?.color || "#64CD65"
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
  const currentAnalysisPatient = useAtomValue(currentAnalysisPatientAtom)
  const [allRoi] = useAtom(RoiAtom)
  const currentStudyInfo = useAtomValue(CurrentStudyInfoAtom)
  const [majorOsteoporotic, setMajorOsteoporotic] = useState<number | null>(
    null,
  )
  const [hipFracture, setHipFracture] = useState<number | null>(null)

  useEffect(() => {
    const colors = ["#F36F6E", "#F1B580", "#FFEE8C", "#B4EEB4", "#64CD65"]
    const r = pipe(
      result,
      D.get(currentScanId),
      O.map((s) => {
        return match<AnalysisResult, BMDAnalysisDataType[]>(s)
          .with({ Kind: "forearm-result" }, (v) => {
            v.FractureRisk &&
              setMajorOsteoporotic(
                v.FractureRisk.TenYearFractureProbability.MajorOsteoporotic,
              )
            v.FractureRisk &&
              setHipFracture(
                v.FractureRisk.TenYearFractureProbability.HipFracture,
              )
            return pipe(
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
              // todo 只显示桡骨33%
              A.filter((s) => s.name === "桡骨33%"),
              F.toMutable,
            )
          })
          .otherwise(() => [])
      }),
      O.toNullable,
    )

    if (r) {
      if (r[0]) {
        // todo 选中列表桡骨33%
        const row = r.filter((s) => s.name === "桡骨33%")[0]
        row && setRow(row)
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

  const age = currentStudyInfo?.patientAge || 0
  const isShowFrax = age >= 40 && age <= 90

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
      render: (BMD, record) => {
        return (
          <div>{!record.Area || record.Area === 0 ? "-" : Numerical(BMD)}</div>
        )
      },
    },
    {
      title: "骨矿盐含量（BMC）",
      dataIndex: "BMC",
      key: "BMC",

      render: (BMC, record) => {
        return (
          <div>{!record.Area || record.Area === 0 ? "-" : Numerical(BMC)}</div>
        )
      },
    },
    {
      title: "面积（cm²）",
      dataIndex: "Area",
      key: "Area",
      render: (area, record) => {
        return (
          <div>{!record.Area || record.Area === 0 ? "-" : Numerical(area)}</div>
        )
      },
    },
    {
      title: "T值",
      width: 80,
      dataIndex: "Tvalue",
      key: "Tvalue",
      render: (t, record) => {
        return (
          <div>
            {age >= 20
              ? !record.Area || record.Area === 0
                ? "-"
                : Numerical(t, 2)
              : "-"}
          </div>
        )
      },
    },
    {
      title: "Z值",
      width: 80,
      dataIndex: "Zvalue",
      key: "Zvalue",
      render: (z, record) => {
        return (
          <div>{!record.Area || record.Area === 0 ? "-" : Numerical(z, 2)}</div>
        )
      },
    },
  ]

  return (
    <div className={style.main}>
      <BMDAnalysisChartsBox />
      <div className={style.table}>
        <Table
          // scroll={isShowCharts ? { x: "100%", y: "calc(100vh - 87rem)" } : {}}
          bordered
          dataSource={data}
          columns={ForearmColumns}
          pagination={false}
          onRow={onClickRow}
          rowClassName={setRowClassName}
        />
      </div>
      <div className={style.fractureRate}>
        <div className={style.title}>10年骨折概率</div>
        <div className={csn("flex a-center")}>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>髋关节</div>
            <div className={style.desc}>
              {isShowFrax ? Numerical(hipFracture, 1, "-", "%") : "-"}
            </div>
          </div>
          <div className={csn(style.item, "flex a-center")}>
            <div className={style.label}>原发性骨质疏松骨折</div>
            <div className={style.desc}>
              {isShowFrax ? Numerical(majorOsteoporotic, 1, "-", "%") : "-"}
            </div>
          </div>
        </div>
        {!isShowFrax ? (
          <div className={style.fraxTips}>FRAX分析年龄范围为40~90岁</div>
        ) : (
          ""
        )}
      </div>
    </div>
  )
}
