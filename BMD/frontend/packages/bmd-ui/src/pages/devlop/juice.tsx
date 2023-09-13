import BoneAnalysisCharts from "@features/echarts/bone-analysis-charts"
import { ReportCharts } from "@features/echarts/report-charts"
import { BoneCharts } from "@features/echarts/bone-charts"
import { FC } from "react"
import { FollowCharts } from "@features/echarts/follow-charts"
import { WordCloudCharts } from "@features/echarts/word-cloud-charts"
import { RelationshipCharts } from "@features/echarts/relationship-charts"

export const Juice: FC<{}> = () => {
  return (
    <div>
      <div className="flex a-center" style={{ height: "500px" }}>
        <div style={{ height: "100%", width: "50%" }}>
          <WordCloudCharts />
        </div>
        <div style={{ height: "100%", width: "50%" }}>
          <RelationshipCharts />
        </div>
      </div>
      {/* <div className="flex a-center" style={{ height: "500px" }}>
        <div style={{ height: "100%", width: "50%" }}>
          <BoneAnalysisCharts />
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
          <FollowCharts />
        </div>
      </div> */}
    </div>
  )
}
