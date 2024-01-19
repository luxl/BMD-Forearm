import {
  CurrentAnalysisScanIdAtom,
  ResultAtom,
} from "@atoms/analysis/analysis-atom"
import style from "@styles/features/analysis/enhanced-analysis.module.scss"
import { Table } from "antd"
import { ColumnsType } from "antd/es/table"
import { useAtomValue } from "jotai"
import { FC, useState } from "react"
import { match } from "ts-pattern"

type CulturalLevel = {
  waterContent: number
  intracellularFluid: number
  extracellularFluid: number
}
export type CulturalLevelDate = CulturalLevel & {
  key: string
}
// 增强分析
export const EnhancedAnalysis: FC<{}> = () => {
  const result = useAtomValue(ResultAtom)
  const currentScanId = useAtomValue(CurrentAnalysisScanIdAtom)
  const [data, setData] = useState<CulturalLevelDate[]>([])

  return (
    <div className={style.main}>
      <div className={style.table} style={{ height: "100%", marginTop: 0 }}>
        <Table
          bordered
          dataSource={data}
          scroll={{ y: "calc(100vh - 64rem)" }}
          columns={columns}
          pagination={false}
        />
      </div>
    </div>
  )
}

const columns: ColumnsType<CulturalLevelDate> = [
  {
    title: "全身含水量（TBW）",
    dataIndex: "waterContent",
    key: "waterContent",
  },
  {
    title: "细胞内液",
    dataIndex: "  intracellularFluid",
    key: "  intracellularFluid",
  },
  {
    title: "细胞外液",
    dataIndex: "extracellularFluid",
    key: "extracellularFluid",
  },
]
