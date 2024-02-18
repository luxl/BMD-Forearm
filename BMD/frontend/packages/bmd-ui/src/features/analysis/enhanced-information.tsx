import {
  CurrentAnalysisScanIdAtom,
  AnalysisResultAtom,
  selectedRowDataAtom,
} from "@atoms/analysis/analysis-atom"
import { D, O, pipe } from "@mobily/ts-belt"
import {
  AllPositionType,
  OrthopedicHipEnhancedPositionType,
  OrthopedicHipEnhancedPositionTypeMap,
} from "@schema/analysis/analysis-result-schema"
import style from "@styles/features/analysis/bone-density-analysis.module.scss"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import { useAtom, useAtomValue } from "jotai"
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
export type BMDAnalysisDataType = BoneDensity & {
  key: string
}
// 增强信息
export const EnhancedInformation: FC<{}> = () => {
  const result = useAtomValue(AnalysisResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [data, setData] = useState<BMDAnalysisDataType[]>([])
  const [row, setRow] = useAtom(selectedRowDataAtom)

  useEffect(() => {
    const r = pipe(
      result,
      O.fromNullable,
      O.flatMap(D.get(currentScanId)),
    ) as any
    if (r && r.EnhancedGruenBoneDensity) {
      let list = pipe(r.EnhancedGruenBoneDensity, D.keys) as AllPositionType[]
      let data: BMDAnalysisDataType[] = list.map((s, i) => {
        return {
          color: "",
          key: s,
          name: OrthopedicHipEnhancedPositionTypeMap[
            s as OrthopedicHipEnhancedPositionType
          ],
          Area: r.EnhancedGruenBoneDensity[s].Area,
          BMD: r.EnhancedGruenBoneDensity[s].BMD,
          BMC: r.EnhancedGruenBoneDensity[s].BMC,
          Tvalue: r.EnhancedGruenBoneDensity[s].Tvalue,
          Zvalue: r.EnhancedGruenBoneDensity[s].Zvalue,
        }
      })
      if (data[0]) setRow(data[0])
      setData(data)
    } else {
      setData([])
      setRow(D.makeEmpty())
    }
  }, [result, currentScanId])

  return (
    <div className={style.main}>
      <div className={style.table} style={{ height: "100%", marginTop: 0 }}>
        <Table
          bordered
          dataSource={data}
          scroll={{ y: "calc(100vh - 64rem)" }}
          columns={match(result[currentScanId]?.Kind)
            .with("orthopedic-hip-result", () => OtherColumns)
            .otherwise(() => [])}
          pagination={false}
        />
      </div>
    </div>
  )
}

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
      return (
        <div style={{ textAlign: "right" }}>
          {Math.floor(BMD * 1000) / 1000 || "-"}
        </div>
      )
    },
  },
  {
    title: "BMC（g）",
    dataIndex: "BMC",
    key: "BMC",
    render: (BMC) => {
      return <div>{Math.floor(BMC * 1000) / 1000 || "-"}</div>
    },
  },
  {
    title: "面积（cm²）",
    dataIndex: "Area",
    key: "Area",
    render: (area) => {
      return <div>{Math.floor(area * 1000) / 1000 || "-"}</div>
    },
  },
]
