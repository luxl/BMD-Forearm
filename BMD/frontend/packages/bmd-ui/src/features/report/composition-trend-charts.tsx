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

// 成分趋势：Android / 全身
export const CompositionTrendCharts: FC<{
  chartsData: {
    xData: number[]
    y1Data: number[]
    y2Data: number[]
    y3Data: number[]
  } | null
  type: string
}> = ({ chartsData, type }) => {
  if (!chartsData) return null
  const chartRef = useRef<HTMLDivElement>(null)

  let option: EChartsOption
  option = {
    title: {
      text: "成分趋势: " + type,
      left: "center",
      textStyle: {
        fontSize: 12,
      },
    },
    legend: {
      data: ["全部", "肌肉", "脂肪"],
      right: 0,
      top: "middle",
      orient: "vertical",
      inactiveBorderWidth: 0,
      itemHeight: 6,
      itemStyle: {
        decal: {
          symbol: ["rect", "triangle", "circlec"],
        },
      },
      lineStyle: {
        width: 1,
      },
      textStyle: {
        fontSize: 10,
      },
    },
    tooltip: {
      show: false,
    },
    emphasis: {
      disabled: true,
    },
    grid: {
      left: "58px",
      right: "60px",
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
        boundaryGap: true,
        nameLocation: "middle",
        position: "bottom",
        nameTextStyle: {
          padding: [8, 0, 0, 0],
        },
        axisLabel: {
          show: true,
          interval: 0,
          // rotate: chartsData.xData.length > 5 ? 35 : 0,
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
        symbol: "rect",
        data: chartsData.y1Data,
        lineStyle: {
          color: "#0000FF",
          width: 1,
        },
        itemStyle: {
          color: "#0000FF",
        },
      },
      {
        name: "肌肉",
        type: "line",
        symbol: "triangle",
        data: chartsData.y2Data,
        itemStyle: {
          color: "#00C000",
        },
        lineStyle: {
          color: "#00C000",
          width: 1,
        },
      },
      {
        name: "脂肪",
        type: "line",
        symbol: "circlec",
        data: chartsData.y3Data,
        itemStyle: {
          color: "#FF0000",
        },
        lineStyle: {
          color: "#FF0000",
          width: 1,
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
