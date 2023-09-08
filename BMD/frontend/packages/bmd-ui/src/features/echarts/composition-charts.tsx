import IconImg from "@assets/imgs/echarts/echarts-icon.png"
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

// 成分图标
export const CompositionCharts: FC<{}> = () => {
  const chartRef = useRef<HTMLDivElement>(null)
  let option: EChartsOption
  option = {
    title: {
      text: "Trend: L1-L4 (BMD)",
      left: "center",
      textStyle: {
        fontSize: 14,
      },
    },
    tooltip: {
      show: false,
    },

    toolbox: {
      feature: {
        saveAsImage: {},
      },
    },
    emphasis: {
      disabled: true,
    },
    grid: {
      left: "6%",
      right: "4%",
      bottom: "9%",
      containLabel: true,
    },
    xAxis: [
      {
        name: "Age（years）",
        type: "category",
        boundaryGap: false,
        nameLocation: "middle",
        position: "bottom",
        nameTextStyle: {
          padding: [10, 0, 0, 0],
        },
      },
    ],
    yAxis: [
      {
        type: "value",
        name: "%Change vs Baseline",
        min: -2,
        max: 14,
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
        type: "line",
        symbol: "emptyRect",
        lineStyle: {
          width: 1,
          color: "#333",
        },
        itemStyle: {
          color: "#333",
        },
        data: [
          [41, 0],
          [42.5, 2.4],
          [44.5, 6.3],
          [45.5, 8.2],
          {
            value: [46.5, 12, 4],
            symbol: "image://" + IconImg,
            symbolSize: 10,
          },
        ],
      },
    ],
  }
  useEffect(() => {
    let chart: echarts.ECharts | undefined
    if (chartRef.current) {
      chart = echarts.init(chartRef.current)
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
