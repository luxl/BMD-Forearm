import {
  LineChart,
  LineSeriesOption,
  ScatterChart,
  ScatterSeriesOption,
} from "echarts/charts"
import {
  GridComponent,
  MarkAreaComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
} from "echarts/components"
import * as echarts from "echarts/core"
import { UniversalTransition } from "echarts/features"
import { CanvasRenderer } from "echarts/renderers"
import { useEffect, useRef } from "react"
import IconImg from "@assets/imgs/echarts/echarts-icon.png"

echarts.use([
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  GridComponent,
  MarkAreaComponent,
  LineChart,
  ScatterChart,
  CanvasRenderer,
  UniversalTransition,
])

type EChartsOption = echarts.ComposeOption<
  ScatterSeriesOption | LineSeriesOption
>

// 骨密度分析 -数据组
export default function BoneAnalysisCharts() {
  const chartRef = useRef<HTMLDivElement>(null)
  let option: EChartsOption
  option = {
    title: {
      text: "骨密度仪参考：腰椎1",
      left: "center",
      textStyle: {
        fontSize: 14,
      },
    },
    toolbox: {
      feature: {
        saveAsImage: {},
      },
    },
    tooltip: {
      show: false,
      trigger: "axis",
      axisPointer: {
        type: "line",
      },
    },
    grid: {
      left: "2%",
      right: "2%",
      bottom: "8%",
      containLabel: true,
    },
    xAxis: {
      min: 20,
      type: "value",
      name: "年龄 (岁)",
      nameLocation: "middle",
      position: "bottom",
      interval: 10,
      nameTextStyle: {
        lineHeight: 30,
      },
      splitLine: {
        show: false,
      },
      axisLine: {
        show: true,
        onZero: false,
      },
      minorTick: {
        show: true,
        splitNumber: 2,
      },
      boundaryGap: false,
    },
    yAxis: [
      // @ts-ignore
      {
        name: "BMD (g/cm2)",
        type: "value",
        min: 0.433,
        splitLine: {
          show: false,
        },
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
      {
        min: -5,
        max: 2,
        name: "YA T值",
        type: "value",
        position: "right",
        splitLine: {
          show: false,
        },
        minorTick: {
          show: true,
          splitNumber: 2,
        },
      },
    ],
    series: [
      {
        name: "HIGH",
        type: "line",
        symbol: "none",
        lineStyle: {
          color: "#333",
          width: 1,
        },
        data: [
          [20, 1.156],
          [25, 1.156],
          [30, 1.156],
          [35, 1.156],
          [40, 1.156],
          [45, 1.156],
          [50, 1.033],
          [55, 0.973],
          [60, 0.898],
          [65, 0.853],
          [70, 0.785],
          [75, 0.778],
          [80, 0.771],
          [85, 0.765],
          [90, 0.76],
          [95, 0.71],
          [100, 0.68],
        ],
      },
      {
        name: "MIDDLE",
        type: "line",
        symbol: "none",
        lineStyle: {
          color: "#333",
          width: 1,
        },
        data: [
          [20, 0.992],
          [25, 0.992],
          [30, 0.992],
          [35, 0.992],
          [40, 0.992],
          [45, 0.992],
          [50, 0.9],
          [55, 0.85],
          [60, 0.85],
          [65, 0.8],
          [70, 0.75],
          [75, 0.7],
          [80, 0.65],
          [85, 0.6],
          [90, 0.58],
          [95, 0.5],
          [100, 0.48],
        ],
      },
      {
        name: "LOW",
        type: "line",
        symbol: "none",
        lineStyle: {
          color: "#333",
          width: 1,
        },
        data: [
          [20, 0.852],
          [25, 0.852],
          [30, 0.852],
          [35, 0.852],
          [40, 0.852],
          [45, 0.852],
          [50, 0.81],
          [55, 0.79],
          [60, 0.75],
          [65, 0.7],
          [70, 0.68],
          [75, 0.62],
          [80, 0.56],
          [85, 0.5],
          [90, 0.48],
          [95, 0.47],
          [100, 0.46],
        ],
      },
      {
        name: "YA",
        type: "line",
        yAxisIndex: 1,
        data: [
          [0, 0, -5],
          [0, 0, -2.5],
          [0, 0, 2],
        ],
        markArea: {
          silent: true,
          label: {
            color: "#333",
            fontSize: 15,
          },
          data: [
            [
              {
                yAxis: -5,
                name: "骨质疏松",
                label: {
                  fontSize: 12,
                  show: true,
                  position: "insideBottomLeft",
                },
                itemStyle: {
                  color: "red",
                  opacity: 0.8,
                },
              },
              {
                yAxis: -2.5,
              },
            ],
            [
              {
                yAxis: -2.5,
                name: "骨量减少",
                label: {
                  fontSize: 12,
                  show: true,
                  position: "insideLeft",
                },
                itemStyle: {
                  color: "yellow",
                  opacity: 0.8,
                },
              },
              {
                yAxis: -1,
              },
            ],
            [
              {
                yAxis: -1,
                name: "正常",
                label: {
                  fontSize: 12,
                  show: true,
                  position: "insideTopLeft",
                },
                itemStyle: {
                  color: "green",
                  opacity: 0.8,
                },
              },
              {
                yAxis: 2,
              },
            ],
          ],
        },
      },
      {
        name: "own",
        type: "scatter",
        data: [[60, 0.66]],
        color: "#333",
        symbol: "image://" + IconImg,
        symbolSize: 8,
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
