import EchartsModule from "@features/echarts/Echarts"
import { ReportCharts } from "@features/echarts/report-charts"
import { BoneCharts } from "@features/echarts/bone-charts"
import { CompositionCharts } from "@features/echarts/composition-charts"
import { FC } from "react"

export const Juice: FC<{}> = () => {
  return (
    <div>
      <div className="flex a-center" style={{ height: "500px" }}>
        <div style={{ height: "100%", width: "50%" }}>
          <EchartsModule />
        </div>
        <div style={{ height: "100%", width: "50%" }}>
          <ReportCharts height="100%" width="100%" />
        </div>
      </div>
      <div className="flex a-center" style={{ height: "500px" }}>
        <div style={{ height: "100%", width: "50%" }}>
          <BoneCharts />
        </div>
        <div style={{ height: "100%", width: "50%" }}>
          <CompositionCharts />
        </div>
      </div>
    </div>
  )
}
