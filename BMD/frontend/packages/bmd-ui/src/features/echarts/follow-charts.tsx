import * as echarts from "echarts/core"
import {
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
} from "echarts/components"
import {
  LineChart,
  LineSeriesOption,
  ScatterChart,
  ScatterSeriesOption,
} from "echarts/charts"
import { UniversalTransition } from "echarts/features"
import { CanvasRenderer } from "echarts/renderers"
import { FC, useEffect, useRef } from "react"
import IconImg from "@assets/imgs/echarts/echarts-icon.png"
import { useAtomValue } from "jotai"
import { CurrentAgeAtom, CurrentSexAtom } from "@atoms/analysis/analysis-atom"

echarts.use([
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  LineChart,
  CanvasRenderer,
  UniversalTransition,
])

type EChartsOption = echarts.ComposeOption<
  ScatterSeriesOption | LineSeriesOption
>

const male = {
  y1: [
    [20, 5.63689951],
    [25, 7.3676009],
    [30, 8.78168689],
    [35, 9.97727956],
    [40, 11.01294905],
    [45, 11.92647427],
    [50, 12.74365043],
    [55, 13.48287618],
    [60, 14.15773642],
    [65, 14.77854767],
    [70, 15.3533291],
    [75, 15.88843781],
    [80, 16.38899858],
  ],
  y2: [
    [20, 9.31689951],
    [25, 11.0476009],
    [30, 12.46168689],
    [35, 13.65727956],
    [40, 14.69294905],
    [45, 15.60647427],
    [50, 16.42365043],
    [55, 17.16287618],
    [60, 17.83773642],
    [65, 18.45854767],
    [70, 19.0333291],
    [75, 19.56843781],
    [80, 20.06899858],
  ],
  y3: [
    [20, 15.52689951],
    [25, 17.2576009],
    [30, 18.67168689],
    [35, 19.86727956],
    [40, 20.90294905],
    [45, 21.81647427],
    [50, 22.63365043],
    [55, 23.37287618],
    [60, 24.04773642],
    [65, 24.66854767],
    [70, 25.2433291],
    [75, 25.77843781],
    [80, 26.27899858],
  ],
  y4: [
    [20, 21.73689951],
    [25, 23.4676009],
    [30, 24.88168689],
    [35, 26.07727956],
    [40, 27.11294905],
    [45, 28.02647427],
    [50, 28.84365043],
    [55, 29.58287618],
    [60, 30.25773642],
    [65, 30.87854767],
    [70, 31.4533291],
    [75, 31.98843781],
    [80, 32.48899858],
  ],
}
const female = {
  y1: [
    [20, 18.17086444],
    [25, 19.53739555],
    [30, 20.65393277],
    [35, 21.59795153],
    [40, 22.41569778],
    [45, 23.13700109],
    [50, 23.78222889],
    [55, 24.36590843],
    [60, 24.8987661],
    [65, 25.38894764],
    [70, 25.84278486],
    [75, 26.26529721],
    [80, 26.66053111],
  ],
  y2: [
    [20, 22.41086444],
    [25, 23.77739555],
    [30, 24.89393277],
    [35, 25.83795153],
    [40, 26.65569778],
    [45, 27.37700109],
    [50, 28.02222889],
    [55, 28.60590843],
    [60, 29.1387661],
    [65, 29.62894764],
    [70, 30.08278486],
    [75, 30.50529721],
    [80, 30.90053111],
  ],
  y3: [
    [20, 29.56586444],
    [25, 30.93239555],
    [30, 32.04893277],
    [35, 32.99295153],
    [40, 33.81069778],
    [45, 34.53200109],
    [50, 35.17722889],
    [55, 35.76090843],
    [60, 36.2937661],
    [65, 36.78394764],
    [70, 37.23778486],
    [75, 37.66029721],
    [80, 38.05553111],
  ],
  y4: [
    [20, 36.72086444],
    [25, 38.08739555],
    [30, 39.20393277],
    [35, 40.14795153],
    [40, 40.96569778],
    [45, 41.68700109],
    [50, 42.33222889],
    [55, 42.91590843],
    [60, 43.4487661],
    [65, 43.93894764],
    [70, 44.39278486],
    [75, 44.81529721],
    [80, 45.21053111],
  ],
}

// 随访对比
export const FollowCharts: FC<{ arm: number }> = ({ arm }) => {
  const chartRef = useRef<HTMLDivElement>(null)
  const age = useAtomValue(CurrentAgeAtom)
  const sex = useAtomValue(CurrentSexAtom)

  const list = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80].filter(
    (s) => s >= age,
  )
  const index = 13 - list.length - 1
  const onwData = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80].map(
    (s, i) => {
      if (i === index) {
        return [s, arm]
      }
      return [s, null]
    },
  )
  let option: EChartsOption
  option = {
    title: {
      text: "肌肉脂肪成分参考：全身评估",
      left: "center",
      textStyle: {
        fontSize: 14,
      },
    },
    tooltip: {
      show: false,
    },
    emphasis: {
      disabled: true,
    },
    toolbox: {
      feature: {
        saveAsImage: {},
      },
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "8%",
      containLabel: true,
      show: true,
      borderColor: "transparent",
      backgroundColor: "#b57100",
    },
    xAxis: [
      {
        name: "Age（years）",
        type: "value",
        boundaryGap: false,
        nameLocation: "middle",
        position: "bottom",
        nameTextStyle: {
          padding: [6, 0, 0, 0],
        },
        min: 20,
      },
    ],
    yAxis: [
      {
        type: "value",
        name: "组织（%脂肪）",
        axisLabel: {
          formatter: "{value} %",
        },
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
        type: "value",
        name: "百分位数",
        position: "right",
        axisLine: {
          show: true,
        },
      },
    ],
    series: [
      {
        name: "y1",
        type: "line",
        areaStyle: {
          color: "#c68200",
          opacity: 1,
        },
        lineStyle: {
          color: "#333",
          width: 1,
        },
        symbol: "none",
        data: sex == "Male" ? male.y4 : female.y4,
        endLabel: {
          show: true,
          formatter: "90",
          distance: 5,
        },
      },
      {
        name: "y2",
        type: "line",
        areaStyle: {
          color: "#d69200",
          opacity: 1,
        },
        lineStyle: {
          color: "#333",
          width: 1,
        },
        symbol: "none",
        data: sex == "Male" ? male.y3 : female.y3,
        endLabel: {
          show: true,
          formatter: "50",
          distance: 5,
        },
      },
      {
        name: "y3",
        type: "line",
        areaStyle: {
          color: "#e7a200",
          opacity: 1,
        },
        lineStyle: {
          color: "#333",
          width: 1,
        },
        symbol: "none",
        data: sex == "Male" ? male.y2 : female.y2,
        endLabel: {
          show: true,
          formatter: "10",
          distance: 5,
        },
      },
      {
        name: "y4",
        type: "line",
        areaStyle: {
          color: "#f7b200",
          opacity: 1,
        },
        lineStyle: {
          color: "#333",
          width: 1,
        },
        smooth: 0.6,
        symbol: "none",
        data: sex == "Male" ? male.y1 : female.y1,
        endLabel: {
          show: true,
          formatter: "2",
          distance: 5,
        },
      },
      {
        name: "百分位数",
        type: "line",
        yAxisIndex: 1,
        data: [],
        markArea: {
          silent: true,
          label: {
            color: "#333",
            fontSize: 15,
          },
          data: [
            [
              {
                label: {
                  show: true,
                  position: "insideTopLeft",
                },
                itemStyle: {
                  color: "#b57100",
                },
              },
              {},
            ],
          ],
        },
      },
      {
        name: "own",
        type: "scatter",
        // @ts-ignore
        data: [[age, arm]],
        color: "#333",
        symbol: "image://" + IconImg,
        symbolSize: 10,
        zlevel: 10,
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
