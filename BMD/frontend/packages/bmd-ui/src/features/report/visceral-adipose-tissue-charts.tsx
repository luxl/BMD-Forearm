import {
  LineChart,
  LineSeriesOption,
  ScatterSeriesOption,
} from "echarts/charts"
import { GridComponent } from "echarts/components"
import * as echarts from "echarts/core"
import { UniversalTransition } from "echarts/features"
import { CanvasRenderer } from "echarts/renderers"
import { FC, useEffect, useRef } from "react"

echarts.use([GridComponent, LineChart, CanvasRenderer, UniversalTransition])

type EChartsOption = echarts.ComposeOption<
  ScatterSeriesOption | LineSeriesOption
>

// 成分趋势:内脏脂肪组织
export const VisceralAdiposeTissueCharts: FC<{
  chartsData: { xData: number[]; yData: number[] } | null
}> = ({ chartsData }) => {
  if (!chartsData) return
  const chartRef = useRef<HTMLDivElement>(null)

  let option: EChartsOption
  option = {
    title: {
      text: "成分趋势:内脏脂肪组织",
      left: "center",
      textStyle: {
        fontSize: 12,
      },
    },
    tooltip: {
      show: false,
    },
    emphasis: {
      disabled: true,
    },
    grid: {
      left: "50px",
      right: "40px",
      bottom: "35px",
      top: "45px",
      borderWidth: 1,
      borderColor: "#000",
      show: true,
    },
    xAxis: [
      {
        name: "年龄(岁)",
        type: "category",
        boundaryGap: false,
        nameLocation: "middle",
        position: "bottom",
        nameTextStyle: {
          padding: [8, 0, 0, 0],
        },
        data: chartsData.xData,
      },
    ],
    yAxis: [
      {
        type: "value",
        name: "质量(g)",
        axisLine: {
          show: true,
        },
        axisPointer: {
          snap: true,
        },
        axisTick: {
          show: true,
        },
        boundaryGap: false,
      },
    ],
    series: [
      {
        name: "全部",
        type: "line",
        stack: "Total",
        symbol: "emptyRect",
        data: chartsData.yData,
        lineStyle: {
          color: "rgba(0,0,0,0.9)",
          width: 1,
        },
        itemStyle: {
          color: "rgba(0,0,0,0.9)",
        },
      },
    ],
  }
  useEffect(() => {
    let chart: echarts.ECharts | undefined
    if (
      chartRef.current &&
      chartRef.current.clientWidth &&
      chartRef.current.clientHeight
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

  return <div style={{ width: "100%", height: "100%" }} ref={chartRef}></div>
}
