import { GraphSeriesOption } from "echarts"
import { GraphChart } from "echarts/charts"
import { TitleComponent, TooltipComponent } from "echarts/components"
import * as echarts from "echarts/core"
import { CanvasRenderer } from "echarts/renderers"
import { FC, useEffect, useRef } from "react"

echarts.use([TitleComponent, TooltipComponent, GraphChart, CanvasRenderer])

type EChartsOption = echarts.ComposeOption<GraphSeriesOption>

// 关系图
export const RelationshipCharts: FC<{ width?: string; height?: string }> = ({
  width,
  height,
}) => {
  const chartRef = useRef<HTMLDivElement>(null)
  let option: EChartsOption
  option = {
    tooltip: {},
    animationDurationUpdate: 1500,
    animationEasingUpdate: "quinticInOut",
    series: [
      {
        type: "graph",
        layout: "none",
        symbolSize: 80,
        roam: true,
        label: {
          show: true,
          fontSize: 14,
        },
        edgeSymbolSize: [4, 10],
        edgeLabel: {
          fontSize: 20,
        },
        itemStyle: {
          color: "#E3F9E9",
          borderWidth: 1,
          borderColor: "#44A755",
        },
        data: [
          {
            name: "强度指数:20",
            x: 110,
            y: 110,
          },
          {
            name: "α:20°",
            x: 45,
            y: 45,
          },
          {
            name: "θ:30°",
            x: 110,
            y: 25,
          },
          {
            name: "截面 惯性矩:20°",
            x: 175,
            y: 45,
          },
          {
            name: "截面 面积:20mm²",
            x: 200,
            y: 110,
          },
          {
            name: "d1:2mm",
            x: 175,
            y: 175,
          },
          {
            name: "d2:2mm",
            x: 110,
            y: 200,
          },
          {
            name: "d3:2mm",
            x: 45,
            y: 175,
          },
          {
            name: "y:20mm",
            x: 15,
            y: 110,
          },
        ],
        // links: [],
        links: [
          {
            source: 0,
            target: 1,
            symbolSize: [5, 20],
          },
          {
            source: "强度指数:20",
            target: "α:20°",
          },
          {
            source: "强度指数:20",
            target: "θ:30°",
          },
          {
            source: "强度指数:20",
            target: "截面 惯性矩:20°",
          },
          {
            source: "强度指数:20",
            target: "截面 面积:20mm²",
          },
          {
            source: "强度指数:20",
            target: "d1:2mm",
          },
          {
            source: "强度指数:20",
            target: "d2:2mm",
          },
          {
            source: "强度指数:20",
            target: "d3:2mm",
          },
          {
            source: "强度指数:20",
            target: "y:20mm",
          },
        ],
        lineStyle: {
          opacity: 0.9,
          width: 1,
          curveness: 0,
        },
      },
    ],
  }
  useEffect(() => {
    let chart: echarts.ECharts | undefined
    if (
      chartRef.current &&
      chartRef.current.clientHeight &&
      chartRef.current.clientWidth
    ) {
       chart = echarts.init(chartRef.current, null, { devicePixelRatio: 2.5 })
    }
    function resizeChart() {
      chart?.resize()
    }
    window.addEventListener("resize", resizeChart)
    return () => {
      chart?.dispose()
      window.removeEventListener("resize", resizeChart)
    }
  }, [])
  useEffect(() => {
    if (chartRef.current) {
      const chart = echarts.getInstanceByDom(chartRef.current)
      if (chart) chart.setOption(option)
    }
  }, [option])

  return (
    <div
      style={{
        width: width ? width : "450px",
        height: height ? height : "450px",
      }}
      ref={chartRef}
    ></div>
  )
}
