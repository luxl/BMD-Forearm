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
import { FC, useEffect, useRef } from "react"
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

export const ReportCharts: FC<{ width?: string; height?: string }> = ({
  width,
  height,
}) => {
  const chartRef = useRef<HTMLDivElement>(null)
  let option: EChartsOption
  option = {
    title: {
      text: "骨密度仪参考：腰椎1",
      left: "center",
      textStyle: {
        fontSize: 12,
      },
    },
    tooltip: {
      show: false,
      trigger: "axis",
      axisPointer: {
        type: "line",
      },
    },
    xAxis: {
      min: 20,
      type: "value",
      nameLocation: "middle",
      position: "bottom",
      interval: 10,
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
    },
    grid: {
      left: "25px",
      right: "20px",
      bottom: "20px",
      top: "45px",
    },
    yAxis: [
      // @ts-ignore
      {
        name: "BMD(g/cm2)",
        nameTextStyle: {
          fontSize: 8,
        },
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
        name: "YA T值",
        nameTextStyle: {
          fontSize: 8,
        },
        min: -5,
        max: 2,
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
          color: "rgba(0,0,0,.5)",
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
          color: "rgba(0,0,0,.5)",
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
          color: "rgba(0,0,0,.5)",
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
          [0, 0, -4],
          [0, 0, -3],
          [0, 0, -2],
          [0, 0, -1],
        ],
        markArea: {
          silent: true,
          label: {
            color: "#333",
            fontSize: 10,
          },
          data: [
            [
              {
                yAxis: -5,
                label: {
                  show: true,
                  position: "insideBottomLeft",
                },
                itemStyle: {
                  color: "rgb(255,0,0)",
                  opacity: 0.8,
                },
              },
              {
                yAxis: -4,
              },
            ],
            [
              {
                yAxis: -4,
                label: {
                  show: true,
                  position: "insideLeft",
                },
                itemStyle: {
                  color: "rgb(255,129,0)",
                  opacity: 0.8,
                },
              },
              {
                yAxis: -3,
              },
            ],
            [
              {
                yAxis: -3,
                label: {
                  show: true,
                  position: "insideLeft",
                },
                itemStyle: {
                  color: "rgb(255,255,0)",
                  opacity: 0.8,
                },
              },
              {
                yAxis: -2,
              },
            ],
            [
              {
                yAxis: -2,
                label: {
                  show: true,
                  position: "insideLeft",
                },
                itemStyle: {
                  color: "rgb(0,255,0)",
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
                label: {
                  show: true,
                  position: "insideTopLeft",
                },
                itemStyle: {
                  color: "rgb(0,129,0)",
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
        color: "#2563A5",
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

  return (
    <div
      style={{
        width: width ? width : "180px",
        height: height ? height : "140px",
      }}
      ref={chartRef}
    ></div>
  )
}
